import "server-only";
import { Pool, type PoolClient } from "pg";
import { cookies } from "next/headers";
import {
  randomBytes,
  createHash,
  createHmac,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { settings } from "./env";
let pool: Pool;
export function database() {
  const e = settings();
  return (pool ??= new Pool(
    e.CWL_MODE === "local"
      ? {
          connectionString: e.CWL_LOCAL_DB,
          max: 5,
          options: "-c role=cwl_backend",
        }
      : {
          connectionString: e.DATABASE_URL,
          ssl: {
            rejectUnauthorized: true,
            ca: e.DATABASE_CA?.replaceAll("\\n", "\n"),
          },
          max: 3,
          connectionTimeoutMillis: 8000,
        },
  ));
}
export async function transaction<T>(work: (db: PoolClient) => Promise<T>) {
  const db = await database().connect();
  try {
    await db.query("begin");
    const result = await work(db);
    await db.query("commit");
    return result;
  } catch (e) {
    await db.query("rollback");
    throw e;
  } finally {
    db.release();
  }
}
export function supabase(admin = false) {
  const e = settings();
  if (e.CWL_MODE !== "production") throw Error("Cloud access disabled");
  return createClient(
    e.SUPABASE_URL,
    admin ? e.SUPABASE_SECRET_KEY : e.SUPABASE_PUBLISHABLE_KEY,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    },
  );
}
export class Problem extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export function requireThat(
  value: unknown,
  message = "Access denied.",
  status = 403,
): asserts value {
  if (!value) throw new Problem(message, status);
}
export const token = () => randomBytes(32).toString("base64url");
export const digest = (text: string) =>
  createHash("sha256").update(text).digest("hex");
export const sign = (text: string) =>
  createHmac("sha256", settings().CWL_SIGNING_KEY)
    .update(text)
    .digest("base64url");
export function equal(a: string, b: string) {
  return (
    a.length === b.length &&
    timingSafeEqual(Buffer.from(digest(a)), Buffer.from(digest(b)))
  );
}
export async function hashPassword(password: string, salt = token()) {
  const key = await new Promise<Buffer>((resolve, reject) =>
    scrypt(
      password,
      salt,
      64,
      { N: 32768, r: 8, p: 3, maxmem: 67108864 },
      (error, key) => (error ? reject(error) : resolve(key)),
    ),
  );
  return salt + "." + key.toString("hex");
}
export async function matches(password: string, hash: string) {
  return equal(await hashPassword(password, hash.split(".")[0]), hash);
}
export async function cookie(name: string, value: string, maxAge: number) {
  (await cookies()).set(name, value, {
    httpOnly: true,
    secure: settings().CWL_MODE === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  });
}
export type User = {
  id: string;
  email: string | null;
  guest: boolean;
  display_name: string;
  admin: boolean;
};
export async function current(): Promise<User | undefined> {
  const value = (await cookies()).get("cwl")?.value;
  if (!value) return;
  return (
    await database().query<User>(
      "select p.id,p.email,p.guest,p.display_name,exists(select from user_roles where profile_id=p.id and role='admin') as admin from sessions s join profiles p on p.id=s.profile_id where s.digest=$1 and s.expires_at>now() and ($2 or p.guest or p.auth_id is not null)",
      [digest(value), settings().CWL_MODE === "local"],
    )
  ).rows[0];
}
export async function logout() {
  const jar = await cookies();
  const secret = jar.get("cwl")?.value;
  if (secret)
    await database().query("delete from sessions where digest=$1", [
      digest(secret),
    ]);
  jar.delete("cwl");
}
export async function session(id: string) {
  await logout();
  const secret = token();
  await database().query(
    "insert into sessions(profile_id,digest,expires_at) values ($1,$2,now()+interval '14 days')",
    [id, digest(secret)],
  );
  await cookie("cwl", secret, 14 * 86400);
}
export async function guest() {
  const user = await current();
  if (user) return user;
  const row = (
    await database().query<User>(
      "insert into profiles default values returning id,email,guest,display_name,false as admin",
    )
  ).rows[0];
  await session(row.id);
  return row;
}
export async function limit(key: string, max: number, seconds = 60) {
  const result = await database().query(
    "insert into request_limits(key,hits,expires_at) values($1,1,now()+$2*interval '1 second') on conflict(key) do update set hits=case when request_limits.expires_at<now() then 1 else request_limits.hits+1 end,expires_at=case when request_limits.expires_at<now() then excluded.expires_at else request_limits.expires_at end returning hits",
    [digest(key), seconds],
  );
  requireThat(
    result.rows[0].hits <= max,
    "Please wait before trying again.",
    429,
  );
}
