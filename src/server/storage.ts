import { limits } from "./limits";
import "server-only";
import { mp3Frames } from "./mp3";
import { audioBytes } from "@/templates/draft";
import sharp from "sharp";
import { mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { settings } from "./env";
import {
  database,
  transaction,
  requireThat,
  Problem,
  sign,
  supabase,
  type User,
} from "./core";
const bucket = (path: string) =>
  supabase(true).storage.from(
    path.endsWith(".mp3") ? "gift-audio" : "gift-images",
  );
export async function readMedia(path: string) {
  const e = settings();
  if (e.CWL_MODE === "local")
    return readFile(join(e.CWL_PRIVATE_ROOT, "media", path));
  const { data, error } = await bucket(path).download(path);
  if (error) throw new Problem("Image unavailable.", 404);
  return Buffer.from(await data.arrayBuffer());
}
async function remove(path: string) {
  const e = settings();
  if (e.CWL_MODE === "local")
    await rm(join(e.CWL_PRIVATE_ROOT, "media", path), { force: true });
  else if ((await bucket(path).remove([path])).error)
    throw new Problem("Removal pending.", 503);
  await database().query("delete from media_cleanup where storage_path=$1", [
    path,
  ]);
}
export function signed(id: string, scope: string) {
  const exp = Date.now() + 15 * 60000;
  return (
    "/api/image/" +
    id +
    "?scope=" +
    (scope === "owner" ? "owner" : "gift") +
    "&exp=" +
    exp +
    "&sig=" +
    sign([id, scope, exp].join(":"))
  );
}
export async function upload(user: User, id: string, request: Request) {
  const mime = request.headers.get("content-type");
  const audio = mime === "audio/mpeg";
  const { rows } = await database().query(
    "select id from gift_drafts where id=$1 and owner_id=$2 and not locked and expires_at>now()",
    [id, user.id],
  );
  requireThat(rows.length);
  let bytes: Buffer;
  try {
    const raw = Buffer.from(await request.arrayBuffer());
    if (audio) {
      requireThat(raw.length <= audioBytes);
      bytes = mp3Frames(raw);
    } else {
      requireThat(raw.length <= limits().imageBytes);
      const image = sharp(raw, {
        limitInputPixels: limits().pixels,
        failOn: "warning",
      });
      const meta = await image.metadata();
      requireThat(
        ["png", "webp", "jpeg"].includes(meta.format) &&
          mime === "image/" + meta.format &&
          (meta.pages || 1) === 1 &&
          meta.width <= 8000 &&
          meta.height <= 8000,
      );
      bytes = await image
        .rotate()
        .resize(1920, 1920, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 84 })
        .toBuffer();
      requireThat(bytes.length <= limits().imageBytes);
    }
  } catch {
    throw new Problem(
      audio
        ? "Use a valid MP3 up to 8 MB."
        : "Use a still JPG, PNG or WebP within the configured file and pixel limits.",
    );
  }
  const media = randomUUID(),
    path = id + "/" + media + (audio ? ".mp3" : ".webp"),
    env = settings();
  await database().query("insert into media_cleanup(storage_path) values($1)", [
    path,
  ]);
  if (env.CWL_MODE === "local") {
    const dir = join(env.CWL_PRIVATE_ROOT, "media");
    await mkdir(join(dir, id), { recursive: true });
    await writeFile(join(dir, path), bytes, { flag: "wx" });
  } else {
    const { error } = await bucket(path).upload(path, bytes, {
      contentType: audio ? "audio/mpeg" : "image/webp",
    });
    requireThat(!error, "Upload failed.", 503);
  }
  try {
    await transaction(async (db) => {
      const r = await db.query(
        "select v.max_photos,t.code from gift_drafts d join template_versions v on v.id=d.version_id join templates t on t.id=v.template_id where d.id=$1 and d.owner_id=$2 and not locked and d.expires_at>now() for update of d",
        [id, user.id],
      );
      requireThat(r.rowCount);
      const count = await db.query(
        "select id from gift_media where draft_id=$1 and (storage_path like '%.mp3')=$2",
        [id, audio],
      );
      requireThat(
        audio
          ? ["CWL016", "CWL017"].includes(r.rows[0].code) &&
              count.rows.length < 3
          : count.rows.length <
              Math.min(r.rows[0].max_photos, limits().uploads),
        audio
          ? "Use up to three MP3s per New Year gift."
          : "Photo limit reached.",
        400,
      );
      await db.query("select pg_advisory_xact_lock(50902)");
      const total = await db.query(
        "select coalesce(sum(bytes),0) as used from gift_media",
      );
      requireThat(
        Number(total.rows[0].used) + bytes.length <= limits().mediaBytes,
        "Media storage is full. Please contact support.",
        409,
      );
      await db.query(
        "insert into gift_media(id,owner_id,draft_id,storage_path,bytes) values($1,$2,$3,$4,$5)",
        [media, user.id, id, path, bytes.length],
      );
      await db.query("delete from media_cleanup where storage_path=$1", [path]);
    });
  } catch (err) {
    await remove(path);
    throw err;
  }
  return { id: media, src: signed(media, "owner") };
}
export async function erase(user: User, id: string) {
  const path = await transaction(async (db) => {
    const row = (
      await db.query(
        "select m.storage_path,m.draft_id from gift_media m join gift_drafts d on d.id=m.draft_id where m.id=$1 and m.owner_id=$2 and not d.locked for update of d",
        [id, user.id],
      )
    ).rows[0];
    requireThat(row);
    await db.query("delete from gift_media where id=$1", [id]);
    await db.query("insert into media_cleanup(storage_path) values($1)", [
      row.storage_path,
    ]);
    return row.storage_path;
  });
  await remove(path);
  return {};
}
export async function cleanup(apply = false) {
  const expired =
    "expires_at<=now() and status in ('AWAITING_PAYMENT','DELIVERED','REVISION_REQUESTED')";
  const inactive =
    "status in ('EXPIRED','CANCELLED','REFUNDED') or (" + expired + ")";
  const abandoned = "not locked and expires_at<=now()";
  const media = `m.draft_id=d.id and (
  (not d.locked and d.expires_at<=now()) or
  exists(select from orders where id in(select order_id from gifts where draft_id=d.id)
  and (${inactive}) and (status in ('CANCELLED','REFUNDED') or expires_at<=now()-$1*interval '1 day')) or
  (m.created_at<now()-interval '1 day' and not d.locked and not coalesce(d.content->'tracks','[]') @> jsonb_build_array(jsonb_build_object('id',m.id)) and not coalesce(d.content->'photos','[]') @> jsonb_build_array(jsonb_build_object('id',m.id))))`;
  const queue =
    "select storage_path from media_cleanup where created_at<now()-interval '1 hour'";
  const grace = [limits().grace];
  if (!apply) {
    const { rows } = await database().query(
      `select
     (select count(*) from sessions where expires_at<now()) as sessions,
     (select count(*) from request_limits where expires_at<now()) as counters,
     (select count(*) from payment_evidence where expires_at<=now()) as evidence,
     (select count(*) from orders where ${expired}) as orders,
     (select count(*) from gift_drafts where ${abandoned}) as drafts,
     (select count(*) from gift_media m,gift_drafts d where ${media}) as photos,
     (select count(*) from wedding_rsvps where gift_id in(select id from gifts where expires_at<=now())) as rsvps,
     (select count(*) from (${queue}) q) as queued`,
      grace,
    );
    return { dryRun: true, eligible: rows[0] };
  }
  const pending = await transaction(async (db) => {
    await db.query(
      "delete from sessions where expires_at<now();delete from request_limits where expires_at<now()",
    );
    await db.query("delete from payment_evidence where expires_at<=now()");
    await db.query("update orders set status='EXPIRED' where " + expired);
    await db.query(
      `with removed as (delete from gift_media m using gift_drafts d where ${media} returning m.storage_path)
    insert into media_cleanup(storage_path,created_at) select storage_path,now()-interval '2 hours' from removed on conflict do nothing`,
      grace,
    );
    await db.query("delete from gift_drafts where " + abandoned);
    await db.query(
      "update gifts set revoked=true where order_id in(select id from orders where status in ('EXPIRED','CANCELLED','REFUNDED')) and not revoked",
    );
    await db.query(
      "delete from wedding_rsvps where gift_id in(select id from gifts where expires_at<=now())",
    );
    return db.query(queue + " order by created_at limit 100");
  });
  let removed = 0;
  const until = Date.now() + 30000;
  for (const row of pending.rows) {
    if (Date.now() > until) break;
    await remove(row.storage_path);
    removed++;
  }
  return { dryRun: false, removed };
}
