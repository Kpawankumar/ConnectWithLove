import { cookies } from "next/headers";
import { z } from "zod";
import { findProduct } from "@/data/products";
import { compose, draftSchema, initial, validate } from "@/templates/draft";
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
import { settings } from "./env";
export async function openDraft(user: User, slug: string, id?: string) {
  const p = findProduct(slug);
  requireThat(p, "Design unavailable.", 404);
  return transaction(async (db) => {
    const version = (
      await db.query(
        "select v.id from template_versions v join templates t on t.id=v.template_id where t.code=$1 and v.version=$2 and v.published and t.published",
        [p.id, p.templateVersion],
      )
    ).rows[0];
    requireThat(version, "Design unavailable.", 404);
    await db.query("select id from profiles where id=$1 for update", [user.id]);
    let draft = (
      await db.query(
        "select id,content,revision,password_hash is not null as protected from gift_drafts where owner_id=$1 and version_id=$2 and not locked and expires_at>now() and ($3::uuid is null or id=$3) order by updated_at desc limit 1",
        [user.id, version.id, id],
      )
    ).rows[0];
    if (id) requireThat(draft);
    if (!draft)
      draft = (
        await db.query(
          "insert into gift_drafts(owner_id,version_id,content) values($1,$2,$3) returning id,content,revision,false as protected",
          [user.id, version.id, initial(p)],
        )
      ).rows[0];
    const media = await db.query(
      "select id from gift_media where draft_id=$1 order by created_at",
      [draft.id],
    );
    const form = draftSchema.parse(draft.content);
    form.photos = form.photos.filter((photo) =>
      media.rows.some((m) => m.id === photo.id),
    );
    for (const m of media.rows)
      if (!form.photos.some((photo) => m.id === photo.id))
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
export async function saveDraft(user: User, input: unknown, checkout: boolean) {
  const {
    id,
    revision,
    content: f,
    password,
    email,
  } = z
    .object({
      id: z.uuid(),
      revision: z.number().int().nonnegative(),
      content: draftSchema,
      password: z.string().max(128).optional(),
      email: z.email().max(254).optional(),
    })
    .parse(input);
  const passwordHash = password
    ? await hashPassword(z.string().min(8).parse(password))
    : null;
  return transaction(async (db) => {
    const row = (
      await db.query(
        `select d.*,t.slug,v.price_paise,v.max_photos,v.validity_days,v.version from gift_drafts d join template_versions v on d.version_id=v.id join templates t on t.id=v.template_id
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
      p &&
        p.templateVersion === row.version &&
        p.price * 100 === row.price_paise &&
        p.maximumPhotos === row.max_photos &&
        p.validityDays === row.validity_days,
      "Catalog changed. Refresh this design.",
      409,
    );
    const media = await db.query(
      "select id from gift_media where draft_id=$1 and owner_id=$2",
      [id, user.id],
    );
    const ids = f.photos.map((t) => t.id);
    requireThat(
      new Set(ids).size === ids.length &&
        ids.every((i) => media.rows.some((r) => r.id === i)) &&
        ids.length <= p.maximumPhotos,
      "Invalid photo selection.",
      400,
    );
    const hash = f.protect ? passwordHash || row.password_hash : null;
    await db.query(
      "update gift_drafts set content=$2,password_hash=$3,revision=revision+1,expires_at=now()+interval '30 days',locked=$4 where id=$1",
      [id, f, hash, checkout],
    );
    if (!checkout) return { revision: revision + 1, protected: !!hash };
    requireThat(!f.protect || hash, "Set a gift password.", 400);
    requireThat(email, "Enter a contact email.", 400);
    for (let step = 0; step < 5; step++) {
      const issue = validate(p, f, step);
      requireThat(!issue, issue || "", 400);
    }
    const data = compose(p, f);
    requireThat(
      data.success && ids.length === media.rows.length,
      "Review your draft and photos.",
      400,
    );
    const unlock = f.unlock ? new Date(f.unlock + "+05:30") : null;
    requireThat(
      !unlock || unlock.getTime() < Date.now() + 366 * 86400000,
      "Choose an unlock date within one year.",
      400,
    );
    const expiry = new Date(
      Math.max(Date.now(), unlock?.getTime() || 0) +
        row.validity_days * 86400000,
    );
    const access = user.guest ? token() : null;
    const order = (
      await db.query(
        "insert into orders(owner_id,email,total_paise,access_token,expires_at) values($1,$2,$3,$4,$5) returning id",
        [user.id, email, row.price_paise, access, expiry],
      )
    ).rows[0];
    await db.query(
      "insert into order_items(order_id,draft_id,version_id,price_paise) values($1,$2,$3,$4)",
      [order.id, id, row.version_id, row.price_paise],
    );
    await db.query(
      "insert into gifts(owner_id,order_id,draft_id,version_id,token,snapshot,password_hash,unlock_at,expires_at) values($1,$2,$3,$4,$5,$6,$7,$8,$9)",
      [
        user.id,
        order.id,
        id,
        row.version_id,
        token(),
        data.data,
        hash,
        unlock,
        expiry,
      ],
    );
    return { orderId: order.id, access };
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
      row.status === "delivered" &&
      !row.disabled,
    "This gift is unavailable.",
    404,
  );
  requireThat(
    row.expires_at > Date.now(),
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
    if (op === "simulate") {
      requireThat(
        settings().CWL_MODE === "local" &&
          row.payment_status === "unpaid" &&
          row.status === "pending" &&
          row.expires_at > Date.now(),
      );
      await db.query(
        "insert into payments(order_id,provider,reference,amount_paise,status) select id,'local',$2,total_paise,'paid' from orders where id=$1",
        [row.order_id, token()],
      );
      await db.query(
        "update orders set payment_status='paid',status='delivered' where id=$1",
        [row.order_id],
      );
    } else if (op === "regenerate" || op === "revoke") {
      requireThat(
        row.payment_status === "paid" &&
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
      `select o.id,o.created_at,o.total_paise,o.status,o.payment_status,o.access_token,g.id as gift_id,g.unlock_at,g.expires_at,g.disabled,g.revoked,g.expires_at<=now() as expired,t.name,t.slug,case when o.payment_status='paid' and o.status='delivered' and not g.revoked and not g.disabled and g.expires_at>now() then g.token end as token
from orders o join gifts g on o.id=g.order_id join template_versions v on g.version_id=v.id join templates t on t.id=v.template_id where case when $2::text is null then o.owner_id=$1 else o.access_token=$2 and o.expires_at>now() end order by o.created_at desc`,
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
