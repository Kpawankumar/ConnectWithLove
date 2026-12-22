import "server-only";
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
const bucket = () => supabase(true).storage.from("gift-images");
export async function readMedia(path: string) {
  const e = settings();
  if (e.CWL_MODE === "local")
    return readFile(join(e.CWL_PRIVATE_ROOT, "media", path));
  const { data, error } = await bucket().download(path);
  if (error) throw new Problem("Image unavailable.", 404);
  return Buffer.from(await data.arrayBuffer());
}
async function remove(path: string) {
  const e = settings();
  if (e.CWL_MODE === "local")
    await rm(join(e.CWL_PRIVATE_ROOT, "media", path), { force: true });
  else if ((await bucket().remove([path])).error)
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
  const { rows } = await database().query(
    "select id from gift_drafts where id=$1 and owner_id=$2 and not locked and expires_at>now()",
    [id, user.id],
  );
  requireThat(rows.length);
  let bytes: Buffer;
  try {
    const raw = Buffer.from(await request.arrayBuffer());
    requireThat(raw.length <= 5242880);
    const image = sharp(raw, { limitInputPixels: 20000000, failOn: "warning" });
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
    requireThat(bytes.length <= 5242880);
  } catch {
    throw new Problem(
      "Use a still JPG, PNG or WebP under 5 MB and 20 megapixels.",
    );
  }
  const media = randomUUID(),
    path = id + "/" + media + ".webp",
    env = settings();
  await database().query("insert into media_cleanup(storage_path) values($1)", [
    path,
  ]);
  if (env.CWL_MODE === "local") {
    const dir = join(env.CWL_PRIVATE_ROOT, "media");
    await mkdir(join(dir, id), { recursive: true });
    await writeFile(join(dir, path), bytes, { flag: "wx" });
  } else {
    const { error } = await bucket().upload(path, bytes, {
      contentType: "image/webp",
    });
    requireThat(!error, "Upload failed.", 503);
  }
  try {
    await transaction(async (db) => {
      const r = await db.query(
        "select v.max_photos from gift_drafts d join template_versions v on v.id=d.version_id where d.id=$1 and d.owner_id=$2 and not locked and d.expires_at>now() for update of d",
        [id, user.id],
      );
      requireThat(r.rowCount);
      const count = await db.query(
        "select id from gift_media where draft_id=$1",
        [id],
      );
      requireThat(
        count.rows.length < r.rows[0].max_photos,
        "Photo limit reached.",
        400,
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
export async function cleanup() {
  const db = database();
  await db.query(
    "delete from sessions where expires_at<now();delete from request_limits where expires_at<now()",
  );
  await db.query("delete from payment_evidence where expires_at<=now()");
  await db.query(
    "update orders set status='EXPIRED' where expires_at<=now() and status in ('AWAITING_PAYMENT','DELIVERED','REVISION_REQUESTED')",
  );
  await db.query(`with removed as (delete from gift_media m using gift_drafts d where m.draft_id=d.id and
((not d.locked and d.expires_at<now()) or exists(select from gifts g join orders o on o.id=g.order_id where g.draft_id=d.id and o.status in ('EXPIRED','CANCELLED','REFUNDED')) or (m.created_at<now()-interval '1 day' and not d.locked and not coalesce(d.content->'photos','[]') @> jsonb_build_array(jsonb_build_object('id',m.id)))) returning m.storage_path)
insert into media_cleanup(storage_path,created_at) select storage_path,now()-interval '2 hours' from removed on conflict do nothing`);
  await db.query(
    "delete from gift_drafts where not locked and expires_at<now()",
  );
  await db.query(
    "update gifts set revoked=true where order_id in(select id from orders where status in ('EXPIRED','CANCELLED','REFUNDED')) and not revoked",
  );
  await db.query(
    "delete from wedding_rsvps where gift_id in(select id from gifts where expires_at<now())",
  );
  const pending = await db.query(
    "select storage_path from media_cleanup where created_at<now()-interval '1 hour' limit 100",
  );
  for (const row of pending.rows) await remove(row.storage_path);
  return { removed: pending.rows.length };
}
