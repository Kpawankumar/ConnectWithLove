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
    return cleanup();
  }
  requireThat(
    req.headers.get("origin") === env.CWL_ORIGIN,
    "Invalid request origin.",
  );
  const size = Number(req.headers.get("content-length") || 0);
  requireThat(
    size > 0 && size <= (op === "upload" ? 5242880 : 180000),
    "Request too large or empty.",
    413,
  );
  const ip = req.headers.get("x-nf-client-connection-ip") || "direct";
  await limit("api:" + ip, env.CWL_MODE === "local" ? 4000 : 400);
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
  if (op === "save" || op === "checkout")
    return saveDraft(user, body, op === "checkout");
  const id = z.uuid().parse(body.id);
  if (op === "delete-photo") return erase(user, id);
  if (op === "preview") return { data: await ownerPreview(user, id) };
  if (["simulate", "revoke", "regenerate", "disable", "enable"].includes(op))
    return manage(user, op, id);
  if (op === "request") {
    const kind = z.enum(["change", "deletion"]).parse(body.kind);
    const result = await database().query(
      "insert into custom_requests(owner_id,order_id,kind,body) select $1,id,$3,$4 from orders where id=$2 and owner_id=$1",
      [
        user.id,
        id,
        kind,
        z.string().trim().min(1).max(2000).parse(body.message),
      ],
    );
    requireThat(result.rowCount);
    return {};
  }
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
