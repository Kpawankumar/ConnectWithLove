import { audioBytes } from "@/templates/draft";
import { revalidateTag } from "next/cache";
import { limits } from "@/server/limits";
import { admin, changeAdmin } from "@/server/admin";
import { checkout, details, submit } from "@/server/orders";
import { support, requestHelp } from "@/server/support";
import { storeOpen } from "@/server/business";
import { z } from "zod";
import { settings } from "@/server/env";
import { auth } from "@/server/auth";
import {
  guest,
  current,
  database,
  Problem,
  requireThat,
  limit,
  equal,
} from "@/server/core";
import {
  accessGift,
  dashboard,
  manage,
  openDraft,
  saveDraft,
  ownerPreview,
  renderData,
} from "@/server/gifts";
import { upload, erase, cleanup } from "@/server/storage";
const key = z.string().regex(/^[\w-]{43}$/);
async function handle(req: Request, op: string) {
  const env = settings();
  if (op === "cleanup") {
    requireThat(
      (process.env.CWL_CLEANUP_KEY?.length || 0) >= 32 &&
        equal(
          req.headers.get("authorization") || "",
          "Bearer " + process.env.CWL_CLEANUP_KEY,
        ),
    );
    return cleanup(new URL(req.url).searchParams.get("apply") === "true");
  }
  requireThat(
    req.headers.get("origin") === env.CWL_ORIGIN,
    "Invalid request origin.",
  );
  const size = Number(req.headers.get("content-length") || 0);
  requireThat(
    size > 0 &&
      size <=
        (op === "submit"
          ? limits().imageBytes + 8192
          : op === "upload"
            ? req.headers.get("content-type") === "audio/mpeg"
              ? audioBytes
              : limits().imageBytes
            : 180000),
    "Request too large or empty.",
    413,
  );
  const ip = req.headers.get("x-nf-client-connection-ip") || "direct";
  await limit("api:" + ip, limits().requests);
  if (op === "submit") {
    await limit("pay:" + ip, 20);
    requireThat(
      req.headers.get("content-type")?.startsWith("multipart/form-data"),
      "Use a payment form.",
      415,
    );
    return submit(await current(), await req.formData());
  }
  if (["open", "save", "upload"].includes(op)) await storeOpen();
  if (op === "upload") {
    const actor = await current();
    requireThat(actor);
    await limit("media:" + actor.id, 50);
    return upload(
      actor,
      z.uuid().parse(new URL(req.url).searchParams.get("draft")),
      req,
    );
  }
  requireThat(
    req.headers.get("content-type")?.startsWith("application/json"),
    "Expected JSON.",
    415,
  );
  const body = z.record(z.string(), z.unknown()).parse(await req.json());
  if (["register", "login", "logout", "verify", "forgot", "reset"].includes(op))
    return auth(op, body);
  if (op === "gift" || op === "rsvp") {
    const share = key.parse(body.token);
    const gift = await accessGift(
      share,
      op === "gift"
        ? z.string().min(1).max(128).optional().parse(body.password)
        : undefined,
    );
    if (op === "gift")
      return { data: renderData(gift.snapshot, share, gift.expires_at) };
    requireThat(
      gift.snapshot.templateId === "CWL015" &&
        gift.snapshot.acceptRsvp !== false,
    );
    await limit("rsvp:" + gift.id + ip, 30);
    const r = z
      .object({
        guest: z.string().trim().min(1).max(100),
        reply: z.enum(["Attending", "Unable to attend"]),
      })
      .parse(body);
    await database().query(
      "insert into wedding_rsvps(gift_id,guest,reply) values($1,$2,$3)",
      [gift.id, r.guest, r.reply],
    );
    return {};
  }
  if (op === "support") {
    await limit("support:" + ip, 20);
    return support(body);
  }
  if (op === "details") return details(await current(), body);
  if (op === "order") return dashboard(null, key.parse(body.access));
  if (op === "account") return dashboard(await guest());
  if (op === "open")
    return openDraft(
      await guest(),
      z.string().parse(body.slug),
      z.uuid().optional().parse(body.id),
    );
  if (op === "favorites" || op === "favorite") {
    const user = op === "favorite" ? await guest() : await current();
    if (!user) return { slugs: [] };
    const db = database();
    if (op === "favorite") {
      const { slug, active } = z
        .object({ slug: z.string(), active: z.boolean() })
        .parse(body);
      if (active)
        await db.query(
          "insert into favorites(owner_id,template_id) select $1,id from templates where slug=$2 and published on conflict do nothing",
          [user.id, slug],
        );
      else
        await db.query(
          "delete from favorites where owner_id=$1 and template_id=(select id from templates where slug=$2)",
          [user.id, slug],
        );
    }
    return {
      slugs: (
        await db.query(
          "select t.slug from favorites f join templates t on t.id=f.template_id where f.owner_id=$1 and t.published",
          [user.id],
        )
      ).rows.map((r) => r.slug),
    };
  }
  const user = await current();
  requireThat(user);
  if (op === "profile") {
    requireThat(!user.guest);
    await database().query("update profiles set display_name=$1 where id=$2", [
      z.string().trim().min(1).max(80).parse(body.name),
      user.id,
    ]);
    return {};
  }
  if (op === "save") return saveDraft(user, body);
  if (op === "quote" || op === "checkout")
    return checkout(user, body, op === "checkout");
  if (op === "admin") return admin(user, body);
  if (op === "admin-change") {
    const result = await changeAdmin(user, body);
    if (
      ["settings", "template", "review"].includes(String(body.op)) ||
      body.action === "refund"
    )
      revalidateTag("catalog", { expire: 0 });
    return result;
  }
  if (op === "request") return requestHelp(user, body);
  const id = z.uuid().parse(body.id);
  if (op === "delete-photo") return erase(user, id);
  if (op === "preview") return { data: await ownerPreview(user, id) };
  if (["revoke", "regenerate", "disable", "enable"].includes(op))
    return manage(user, op, id);
  throw new Problem("Unknown request.", 404);
}
export async function POST(
  req: Request,
  { params }: { params: Promise<{ action: string }> },
) {
  const headers = { "Cache-Control": "private, no-store" };
  try {
    return Response.json(await handle(req, (await params).action), { headers });
  } catch (err) {
    if (err && typeof err === "object" && "code" in err && err.code === "23505")
      return Response.json(
        { error: "This entry already exists." },
        { status: 409, headers },
      );
    const invalid = err instanceof z.ZodError || err instanceof SyntaxError;
    const error =
      err instanceof Problem
        ? err
        : new Problem(
            invalid
              ? "Please check your entries."
              : "Service unavailable. Please try again later.",
            invalid ? 400 : 503,
          );
    return Response.json(
      { error: error.message },
      { status: error.status, headers },
    );
  }
}
