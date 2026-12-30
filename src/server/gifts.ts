import { limits } from "./limits";
import { cookies } from "next/headers";
import { z } from "zod";
import { findProduct } from "@/data/products";
import { draftSchema, initial, validTracks } from "@/templates/draft";
import { type GiftData } from "@/templates/model";
import {
  database,
  requireThat,
  transaction,
  token,
  hashPassword,
  matches,
  cookie,
  sign,
  limit,
  type User,
} from "./core";
import { signed } from "./storage";
import { published } from "./catalog";
import { settings } from "./env";
export async function openDraft(user: User, slug: string, id?: string) {
  // A draft must use the current published version, even just after a catalog update.
  const p = await published(slug, { fresh: true });
  requireThat(p, "Design unavailable.", 404);
  return transaction(async (db) => {
    const version = (
      await db.query(
        "select v.id from template_versions v join templates t on t.id=v.template_id where t.code=$1 and v.renderer_version=$2 and v.published and t.published",
        [p.id, p.templateVersion],
      )
    ).rows[0];
    requireThat(version, "Design unavailable.", 404);
    await db.query("select id from profiles where id=$1 for update", [user.id]);
    let draft = (
      await db.query(
        "select id,content,revision,version_id,password_hash is not null as protected from gift_drafts where owner_id=$1 and version_id in(select id from template_versions where template_id=(select template_id from template_versions where id=$2)) and not locked and expires_at>now() and ($3::uuid is null or id=$3) order by updated_at desc limit 1",
        [user.id, version.id, id],
      )
    ).rows[0];
    if (id) requireThat(draft);
    if (draft && draft.version_id !== version.id) {
      const changed = await db.query(
        "update gift_drafts set version_id=$2,revision=revision+1 where id=$1 and not locked returning revision",
        [draft.id, version.id],
      );
      requireThat(changed.rowCount);
      draft.revision = changed.rows[0].revision;
    }
    if (!draft)
      draft = (
        await db.query(
          "insert into gift_drafts(owner_id,version_id,content,expires_at) values($1,$2,$3,now()+$4*interval '1 day') returning id,content,revision,false as protected",
          [user.id, version.id, initial(p), limits().draftDays],
        )
      ).rows[0];
    const media = await db.query(
      "select id,storage_path like '%.mp3' as audio from gift_media where draft_id=$1 order by created_at",
      [draft.id],
    );
    const form = draftSchema.parse(draft.content);
    const songs = media.rows.filter((m) => m.audio);
    form.tracks = form.tracks.filter(
      (t) => t.id.length === 1 || songs.some((s) => s.id === t.id),
    );
    for (const song of songs)
      if (!form.tracks.some((t) => t.id === song.id) && form.tracks.length < 3)
        form.tracks.push({
          id: song.id,
          title: "Our song",
          note: "",
          dedicate: true,
        });
    if (form.music.length > 1 && !form.tracks.some((t) => t.id === form.music))
      form.music = "0";
    form.photos = form.photos.filter((photo) =>
      media.rows.some((m) => !m.audio && m.id === photo.id),
    );
    for (const m of media.rows)
      if (!m.audio && !form.photos.some((photo) => m.id === photo.id))
        form.photos.push({ id: m.id, caption: "" });
    return {
      ...draft,
      content: form,
      images: Object.fromEntries(
        media.rows.map((m) => [m.id, signed(m.id, "owner")]),
      ),
      email: user.email,
      local: settings().CWL_MODE === "local",
    };
  });
}
export async function saveDraft(user: User, input: unknown) {
  const {
    id,
    revision,
    content: f,
    password,
  } = z
    .object({
      id: z.uuid(),
      revision: z.number().int().nonnegative(),
      content: draftSchema,
      password: z.string().max(128).optional(),
    })
    .parse(input);
  const passwordHash = password
    ? await hashPassword(z.string().min(8).parse(password))
    : null;
  return transaction(async (db) => {
    const row = (
      await db.query(
        `select d.*,t.slug,v.price_paise,v.max_photos,v.validity_days,v.renderer_version from gift_drafts d join template_versions v on d.version_id=v.id join templates t on t.id=v.template_id
where d.id=$1 and d.owner_id=$2 and not d.locked and d.expires_at>now() and t.published and v.published for update of d`,
        [id, user.id],
      )
    ).rows[0];
    requireThat(row);
    requireThat(
      row.revision === revision,
      "Draft changed in another tab. Reload before continuing.",
      409,
    );
    const p = findProduct(row.slug);
    requireThat(
      p && p.templateVersion === row.renderer_version,
      "Catalog changed. Refresh this design.",
      409,
    );
    const media = await db.query(
      "select id,storage_path like '%.mp3' as audio from gift_media where draft_id=$1 and owner_id=$2",
      [id, user.id],
    );
    requireThat(
      validTracks(
        f,
        media.rows.filter((r) => r.audio).map((r) => r.id),
        p.slug,
      ),
      "Invalid music selection.",
      400,
    );
    const ids = f.photos.map((t) => t.id);
    requireThat(
      new Set(ids).size === ids.length &&
        ids.every((i) => media.rows.some((r) => !r.audio && r.id === i)) &&
        ids.length <= Math.min(row.max_photos, limits().uploads),
      "Invalid photo selection.",
      400,
    );
    const hash = f.protect ? passwordHash || row.password_hash : null;
    await db.query(
      "update gift_drafts set content=$2,password_hash=$3,revision=revision+1,expires_at=now()+$4*interval '1 day' where id=$1",
      [id, f, hash, limits().draftDays],
    );
    return { revision: revision + 1, protected: !!hash };
  });
}
const giftSql =
  "select g.*,o.payment_status,o.status from gifts g join orders o on o.id=g.order_id ";
export async function accessGift(key: string, pass?: string) {
  const row = (await database().query(giftSql + "where g.token=$1", [key]))
    .rows[0];
  requireThat(
    row &&
      row.payment_status === "paid" &&
      ["DELIVERED", "REVISION_REQUESTED", "EXPIRED"].includes(row.status) &&
      !row.disabled,
    "This gift is unavailable.",
    404,
  );
  requireThat(
    row.status !== "EXPIRED" && row.expires_at > Date.now(),
    "This gift has expired. Thank you for sharing this memory.",
    410,
  );
  requireThat(!row.revoked, "This link is no longer active.", 403);
  requireThat(
    !row.unlock_at || row.unlock_at <= Date.now(),
    "This surprise opens " +
      row.unlock_at?.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) +
      " IST.",
    423,
  );
  if (row.password_hash) {
    const name = "gift_" + row.id;
    if (pass) {
      await limit("unlock:" + row.id, 8, 600);
      requireThat(
        await matches(pass, row.password_hash),
        "Incorrect password.",
        401,
      );
      await cookie(name, sign(key), 3600);
    } else
      requireThat(
        (await cookies()).get(name)?.value === sign(key),
        "Enter the gift password.",
        401,
      );
  }
  return row;
}
export function renderData(snapshot: GiftData, scope: string, expiry?: Date) {
  return {
    ...snapshot,
    expiresAt: expiry?.toISOString(),
    music: snapshot.music?.map((src) =>
      src.startsWith("/") ? src : signed(src, scope),
    ),
    songs: snapshot.songs?.map((s) => ({
      ...s,
      src: s.src.startsWith("/") ? s.src : signed(s.src, scope),
    })),
    photos: snapshot.photos.map((id) =>
      id.startsWith("/") ? id : signed(id, scope),
    ),
  };
}
export async function ownerPreview(user: User, id: string) {
  const row = (
    await database().query(
      giftSql + "where g.id=$1 and (g.owner_id=$2 or $3)",
      [id, user.id, user.admin],
    )
  ).rows[0];
  requireThat(row);
  return renderData(row.snapshot, "owner");
}
export async function manage(user: User, op: string, id: string) {
  return transaction(async (db) => {
    const row = (
      await db.query(
        giftSql + "where g.id=$1 and (g.owner_id=$2 or $3) for update of g,o",
        [id, user.id, user.admin],
      )
    ).rows[0];
    requireThat(row);
    if (op === "regenerate" || op === "revoke") {
      requireThat(
        row.payment_status === "paid" &&
          ["DELIVERED", "REVISION_REQUESTED"].includes(row.status) &&
          !row.disabled &&
          row.expires_at > Date.now(),
      );
      await db.query("update gifts set token=$2,revoked=$3 where id=$1", [
        id,
        token(),
        op === "revoke",
      ]);
    } else {
      requireThat(user.admin && ["disable", "enable"].includes(op));
      await db.query("update gifts set disabled=$2 where id=$1", [
        id,
        op === "disable",
      ]);
    }
    await db.query(
      "insert into audit_logs(actor_id,action,entity_id) values($1,$2,$3)",
      [user.id, op, id],
    );
    return {};
  });
}
export async function dashboard(user: User | null, access?: string) {
  const db = database();
  const orders = (
    await db.query(
      `select o.id,o.reference,o.created_at,o.total_paise,o.status,o.payment_status,o.access_token,g.id as gift_id,g.unlock_at,o.expires_at,g.disabled,g.revoked,o.expires_at<=now() as expired,o.receipt->>'name' as name,t.slug,case when o.payment_status='paid' and o.status in ('DELIVERED','REVISION_REQUESTED') and not g.revoked and not g.disabled and g.expires_at>now() then g.token end as token
from orders o join order_items i on i.order_id=o.id left join gifts g on o.id=g.order_id join template_versions v on i.version_id=v.id join templates t on t.id=v.template_id where case when $2::text is null then o.owner_id=$1 else o.access_token=$2 and o.expires_at>now() end order by o.created_at desc`,
      [user?.id, access],
    )
  ).rows;
  if (access) requireThat(orders.length, "Order link unavailable.", 404);
  const own = user && !access;
  const drafts = own
    ? (
        await db.query(
          "select d.id,d.updated_at,t.slug,t.name,d.content->>'name' as recipient from gift_drafts d join template_versions v on d.version_id=v.id join templates t on t.id=v.template_id where d.owner_id=$1 and not d.locked and d.expires_at>now() order by d.updated_at desc",
          [user.id],
        )
      ).rows
    : [];
  const replies = own
    ? (
        await db.query(
          "select r.gift_id,r.guest,r.reply from wedding_rsvps r join gifts g on g.id=r.gift_id where g.owner_id=$1",
          [user.id],
        )
      ).rows
    : [];
  return {
    orders,
    drafts,
    replies,
    user: own ? user : null,
    local: settings().CWL_MODE === "local",
  };
}
