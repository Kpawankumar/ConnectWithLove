import { z } from "zod";
import { randomInt } from "node:crypto";
import {
  current,
  session,
  logout,
  requireThat,
  database,
  limit,
  sign,
  hashPassword,
  matches,
  supabase,
  transaction,
} from "./core";
import { settings } from "./env";
const password = z.string().min(10).max(128);
export async function auth(op: string, body: unknown) {
  if (op === "logout") {
    await logout();
    return {};
  }
  const { email, code, pass } = z
    .object({
      email: z.email().max(254).toLowerCase(),
      code: z.string().max(20).optional(),
      pass: z.string().max(128).optional(),
    })
    .parse(body);
  await limit("auth:" + email, 12, 600);
  const db = database(),
    local = settings().CWL_MODE === "local";
  const invalid = "The email, password or code is invalid or expired.";
  const login = op === "login",
    register = op === "register",
    forgot = op === "forgot",
    reset = op === "reset";
  if (login || register || reset) password.parse(pass);
  let authId: string | null = null;
  if (local) {
    const row = (
      await db.query("select * from local_accounts where email=$1", [email])
    ).rows[0];
    if (register || forgot) {
      const otp = randomInt(10000000, 100000000).toString(),
        kind = register ? "verify" : "reset",
        hash = sign(email + kind + otp);
      if (register) {
        const result = await db.query(
          "insert into local_accounts(email,password_hash,otp_hash,otp_type,otp_until) values($1,$2,$3,'verify',now()+interval '15 minutes') on conflict(email) do update set password_hash=excluded.password_hash,otp_hash=excluded.otp_hash,otp_until=excluded.otp_until where not local_accounts.verified",
          [email, await hashPassword(pass!), hash],
        );
        requireThat(
          result.rowCount,
          "This address is already registered.",
          409,
        );
      } else if (row?.verified)
        await db.query(
          "update local_accounts set otp_hash=$1,otp_type='reset',otp_until=now()+interval '15 minutes' where email=$2",
          [hash, email],
        );
      return { localCode: otp };
    }
    if (login) {
      requireThat(
        row?.verified && (await matches(pass!, row.password_hash)),
        invalid,
        401,
      );
    } else {
      requireThat(code, invalid);
      const result = await db.query(
        "update local_accounts set verified=true,otp_hash=null,password_hash=coalesce($4,password_hash) where email=$1 and otp_type=$2 and otp_hash=$3 and otp_until>now()",
        [
          email,
          op,
          sign(email + op + code),
          reset ? await hashPassword(pass!) : null,
        ],
      );
      requireThat(result.rowCount, invalid, 401);
    }
  } else {
    const client = supabase();
    if (forgot) {
      await client.auth.resetPasswordForEmail(email);
      return {};
    }
    if (register) {
      const { error } = await client.auth.signUp({ email, password: pass! });
      requireThat(
        !error,
        "Registration failed. Check your email or try again later.",
        400,
      );
      return {};
    }
    const { data, error } = login
      ? await client.auth.signInWithPassword({ email, password: pass! })
      : await client.auth.verifyOtp({
          email,
          token: z.string().min(6).parse(code),
          type: reset ? "recovery" : "signup",
        });
    requireThat(
      !error &&
        data.user?.email_confirmed_at &&
        data.user.email?.toLowerCase() === email,
      invalid,
      401,
    );
    authId = data.user.id;
    if (reset) {
      const changed = await client.auth.updateUser({ password: pass! });
      requireThat(
        !changed.error,
        "Request a new code and use a different password.",
        400,
      );
    }
    await client.auth.signOut({ scope: reset ? "global" : "local" });
  }
  const existing = await current();
  const id = await transaction(async (tx) => {
    const profile = (
      await tx.query(
        "insert into profiles(email,auth_id,guest) values($1,$2,false) on conflict(email) do update set guest=false where profiles.auth_id is not distinct from excluded.auth_id returning id",
        [email, authId],
      )
    ).rows[0];
    requireThat(profile);
    await tx.query(
      "insert into user_roles(profile_id,role) values($1,'customer') on conflict do nothing",
      [profile.id],
    );
    if (reset)
      await tx.query("delete from sessions where profile_id=$1", [profile.id]);
    if (existing?.guest) {
      await tx.query(
        "insert into favorites(owner_id,template_id) select $1,template_id from favorites where owner_id=$2 on conflict do nothing",
        [profile.id, existing.id],
      );
      await tx.query(
        "update gift_drafts set owner_id=$1 where owner_id=$2 and not locked",
        [profile.id, existing.id],
      );
    }
    return profile.id;
  });
  await session(id);
  return {};
}
