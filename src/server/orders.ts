import { limits } from "./limits";
import { z } from "zod";
import type { PoolClient } from "pg";
import sharp from "sharp";
import {
  database,
  requireThat,
  transaction,
  token,
  Problem,
  type User,
} from "./core";
import { business, collection, publicInfo, storeOpen } from "./business";
import { draftSchema, compose, validate, validTracks } from "@/templates/draft";
import { findProduct } from "@/data/products";
import { renderData } from "./gifts";
import { manualUPI } from "./payment";
import { settings } from "./env";

export async function actor(db: PoolClient, id: string) {
  await db.query("select set_config('cwl.actor',$1,true)", [id]);
}
export async function audit(
  db: PoolClient,
  user: User,
  action: string,
  id?: string,
) {
  await db.query(
    "insert into audit_logs(actor_id,action,entity_id) values($1,$2,$3)",
    [user.id, action, id],
  );
}
export async function checkout(user: User, input: unknown, confirm: boolean) {
  const c = await storeOpen();
  const { id, code } = z
    .object({
      id: z.uuid(),
      code: z.string().trim().toUpperCase().max(32).default(""),
    })
    .parse(input);
  return transaction(async (db) => {
    const row = (
      await db.query(
        `select d.*,v.price_paise,v.version,v.renderer_version,v.max_photos,v.validity_days,v.template_id,t.slug,t.name,t.preview,t.published and v.published as live
  from gift_drafts d join template_versions v on d.version_id=v.id join templates t on t.id=v.template_id where d.id=$1 and d.owner_id=$2 for update of d for share of v,t`,
        [id, user.id],
      )
    ).rows[0];
    requireThat(row);
    if (row.locked) {
      const existing = (
        await db.query(
          "select o.id from orders o join order_items i on i.order_id=o.id where i.draft_id=$1 and o.owner_id=$2",
          [id, user.id],
        )
      ).rows[0];
      requireThat(existing);
      return { orderId: existing.id };
    }
    const original = findProduct(row.slug);
    requireThat(
      original &&
        row.live &&
        row.expires_at > Date.now() &&
        original.templateVersion === row.renderer_version,
      "Reopen your draft to check the latest design.",
      409,
    );
    requireThat(
      row.validity_days <= limits().validity,
      "This duration is unavailable. Contact support.",
      409,
    );
    const categories = (
      await db.query(
        "select name from categories c join template_categories tc on tc.category_id=c.id where tc.template_id=$1 and c.published",
        [row.template_id],
      )
    ).rows.map((r) => String(r.name));
    const p = {
      ...original,
      maximumPhotos: Math.min(row.max_photos, limits().uploads),
      categories,
    };
    const f = draftSchema.parse(row.content);
    for (let i = 0; i < 5; i++) {
      const issue = validate(p, f, i);
      requireThat(!issue, issue || "", 400);
    }
    requireThat(
      !f.protect || row.password_hash,
      "Save a gift password first.",
      400,
    );
    const data = compose(p, f);
    const media = await db.query(
      "select id,storage_path like '%.mp3' as audio from gift_media where draft_id=$1 and owner_id=$2",
      [id, user.id],
    );
    const photos = media.rows.filter((m) => !m.audio);
    const audio = media.rows.filter((m) => m.audio).map((m) => m.id);
    requireThat(
      data.success &&
        validTracks(f, audio, p.slug) &&
        audio.every((id) => f.tracks.some((t) => t.id === id)) &&
        photos.length === f.photos.length &&
        photos.every((m) => f.photos.some((x) => x.id === m.id)),
      "Review your photos, songs and draft.",
      400,
    );
    const unlock = f.unlock ? new Date(f.unlock + "+05:30") : null;
    requireThat(
      !unlock || unlock.getTime() < Date.now() + 366 * 86400000,
      "Choose an unlock date within one year.",
      400,
    );
    let discount = 0,
      couponId;
    if (code) {
      const coupon = (
        await db.query(
          "select * from discount_codes where code=$1 and enabled and expires_at>now() and min_paise<=$2 and (template_id is null or template_id=$3) for update",
          [code, row.price_paise, row.template_id],
        )
      ).rows[0];
      requireThat(
        coupon,
        "This discount is invalid, expired or ineligible.",
        400,
      );
      if (coupon.max_uses) {
        const count = (
          await db.query(
            "select count(*) from orders where coupon_id=$1 and status<>'CANCELLED' and (status<>'EXPIRED' or payment_status='paid')",
            [coupon.id],
          )
        ).rows[0].count;
        requireThat(
          Number(count) < coupon.max_uses,
          "This code has reached its usage limit.",
          409,
        );
      }
      discount =
        coupon.amount_paise ??
        Math.floor((row.price_paise * coupon.percent) / 100);
      requireThat(
        discount > 0 && discount < row.price_paise,
        "This code must leave a positive payable amount.",
        400,
      );
      couponId = coupon.id;
    }
    const total = row.price_paise - discount;
    const receipt = {
      name: row.name,
      slug: row.slug,
      preview: row.preview || p.thumbnail,
      price: row.price_paise,
      discount,
      code,
      days: row.validity_days,
      version: row.version,
    };
    if (!confirm)
      return {
        receipt,
        total,
        revision: row.revision,
        email: user.email,
        customer: user.display_name,
        summary: {
          recipient: f.name,
          sender: f.sender,
          occasion: f.occasion,
          photos: f.photos.length,
          unlock,
          protected: f.protect,
        },
        ...publicInfo(c),
      };
    const customer = z
      .object({
        name: z.string().trim().min(1).max(100),
        email: z.email().max(254),
        privacy: z.literal(true),
        terms: z.literal(true),
        revision: z.number(),
        expected: z.number(),
      })
      .parse(input);
    requireThat(
      customer.revision === row.revision && customer.expected === total,
      "Your draft or price changed. Review again.",
      409,
    );
    await actor(db, user.id);
    await db.query("update gift_drafts set locked=true where id=$1", [id]);
    const order = (
      await db.query(
        `insert into orders(owner_id,email,customer_name,total_paise,access_token,expires_at,receipt,coupon_id,accepted_at)
  values($1,$2,$3,$4,$5,now()+interval '7 days',$6,$7,now()) returning id,expires_at`,
        [
          user.id,
          customer.email,
          customer.name,
          total,
          user.guest ? token() : null,
          receipt,
          couponId,
        ],
      )
    ).rows[0];
    await db.query(
      "insert into order_items(order_id,draft_id,version_id,price_paise) values($1,$2,$3,$4)",
      [order.id, id, row.version_id, row.price_paise],
    );
    await db.query(
      `insert into gifts(owner_id,order_id,draft_id,version_id,token,snapshot,password_hash,unlock_at,expires_at)
    values($1,$2,$3,$4,$5,$6,$7,$8,greatest($9::timestamptz,$8::timestamptz+interval '1 day'))`,
      [
        user.id,
        order.id,
        id,
        row.version_id,
        token(),
        data.data,
        row.password_hash,
        unlock,
        order.expires_at,
      ],
    );
    await db.query("update orders set status='AWAITING_PAYMENT' where id=$1", [
      order.id,
    ]);
    return { orderId: order.id };
  });
}

const lookup = z.object({
  id: z.uuid().optional(),
  reference: z.string().trim().toUpperCase().max(40).optional(),
  access: z
    .string()
    .regex(/^[\w-]{43}$/)
    .optional(),
});
export async function details(user: User | undefined, input: unknown) {
  const { id, access, reference } = lookup.parse(input);
  const db = database();
  const o = (
    await db.query(
      `select o.id,o.reference,o.receipt,o.total_paise,o.status,o.payment_status,o.created_at,o.expires_at,o.delivered_at,
 case when o.owner_id=$2 then o.access_token end as access,
 g.id gift_id,g.unlock_at,g.revoked,g.disabled,g.snapshot->>'recipientName' recipient,g.snapshot->>'senderName' sender,
 case when o.payment_status='paid' and o.status in ('DELIVERED','REVISION_REQUESTED') and g.expires_at>now() and not g.disabled and not g.revoked then g.token end as token
 from orders o left join gifts g on g.order_id=o.id where
 ($1::uuid is null or o.id=$1) and ($4::text is null or o.reference=$4) and
 (case when $3::text is not null then o.access_token=$3 and o.expires_at>now() else o.owner_id=$2 and ($1 is not null or $4 is not null) end)`,
      [id, user?.id, access, reference],
    )
  ).rows[0];
  requireThat(
    o,
    "Order unavailable. Sign in or use the private order link.",
    404,
  );
  const c = await business();
  const history = (
    await db.query(
      "select status,created_at from order_history where order_id=$1 order by created_at",
      [o.id],
    )
  ).rows;
  const payments = (
    await db.query(
      "select status,note,created_at from payments where order_id=$1 order by created_at desc",
      [o.id],
    )
  ).rows;
  const requests = access
    ? []
    : (
        await db.query(
          "select kind,status,response from custom_requests where order_id=$1 order by created_at desc",
          [o.id],
        )
      ).rows;
  const canPay =
    o.status === "AWAITING_PAYMENT" &&
    o.expires_at > Date.now() &&
    !c.maintenance;
  if (
    o.expires_at <= Date.now() &&
    ["AWAITING_PAYMENT", "DELIVERED", "REVISION_REQUESTED"].includes(o.status)
  )
    o.status = "EXPIRED";
  return {
    ...o,
    ...publicInfo(c),
    history,
    payments,
    requests,
    screenshotKiB: limits().imageBytes / 1024,
    canPay: canPay && (collection(c) || settings().CWL_MODE === "local"),
    ...(canPay && collection(c)
      ? {
          intent: manualUPI.intent(c, o.reference, o.total_paise),
          upi: c.UPI_ID,
          payee: c.UPI_PAYEE_NAME,
        }
      : {}),
  };
}
export async function submit(user: User | undefined, form: FormData) {
  const c = await storeOpen();
  const local = settings().CWL_MODE === "local";
  requireThat(local || collection(c), "Payment collection is disabled.");
  const { id, access } = lookup.parse(Object.fromEntries(form));
  requireThat(id);
  const ref = z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{8,35}$/)
    .parse(form.get("reference"));
  const file = form.get("screenshot");
  return transaction(async (db) => {
    const o = (
      await db.query(
        "select * from orders where id=$1 and (owner_id=$2 or access_token=$3) and expires_at>now() for update",
        [id, user?.id, access],
      )
    ).rows[0];
    requireThat(o);
    const previous = (
      await db.query(
        "select order_id,status from payments where reference=$1",
        [ref],
      )
    ).rows[0];
    if (
      previous?.order_id === id &&
      ["pending", "paid"].includes(previous.status)
    )
      return {};
    requireThat(
      !previous && o.status === "AWAITING_PAYMENT",
      "Reference already submitted or order is closed.",
      409,
    );
    const payment = (
      await db.query(
        "insert into payments(order_id,provider,reference,amount_paise,status) values($1,$2,$3,$4,'pending') on conflict do nothing returning id",
        [id, local ? "simulation" : "upi", ref, o.total_paise],
      )
    ).rows[0];
    requireThat(payment, "Reference already submitted.", 409);
    if (file instanceof File && file.size) {
      requireThat(
        file.size <= limits().imageBytes,
        "Screenshot is too large. Submit the reference alone.",
        413,
      );
      let bytes: Buffer;
      try {
        const image = sharp(Buffer.from(await file.arrayBuffer()), {
          limitInputPixels: limits().pixels,
          failOn: "warning",
        });
        const meta = await image.metadata();
        if (
          !["png", "jpeg", "webp"].includes(meta.format) ||
          file.type !== "image/" + meta.format ||
          (meta.pages || 1) > 1
        )
          throw Error();
        bytes = await image
          .rotate()
          .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
          .webp()
          .toBuffer();
        if (bytes.length > limits().imageBytes) throw Error();
      } catch {
        throw new Problem("Select a valid still JPG, PNG or WebP screenshot.");
      }
      await db.query("select pg_advisory_xact_lock(50901)");
      const usage = await db.query(
        "select coalesce(sum(octet_length(image)),0) as bytes from payment_evidence",
      );
      requireThat(
        Number(usage.rows[0].bytes) + bytes.length <= limits().evidenceBytes,
        "Screenshot storage is full. Submit the reference alone.",
        413,
      );
      await db.query(
        "insert into payment_evidence(payment_id,image) values($1,$2)",
        [payment.id, bytes],
      );
    }
    await actor(db, o.owner_id);
    await db.query("update orders set status='PAYMENT_SUBMITTED' where id=$1", [
      id,
    ]);
    return {};
  });
}
export async function privateOrder(user: User, id: string) {
  const db = database();
  const row = (
    await db.query(
      `select o.*,g.id gift_id,g.snapshot,g.unlock_at,g.disabled,g.revoked,g.draft_id from orders o left join gifts g on o.id=g.order_id where o.id=$1`,
      [id],
    )
  ).rows[0];
  requireThat(user.admin && row);
  const payments = (
    await db.query(
      "select p.*,e.payment_id is not null as evidence from payments p left join payment_evidence e on e.payment_id=p.id and e.expires_at>now() where p.order_id=$1 order by p.created_at desc",
      [id],
    )
  ).rows;
  const history = (
    await db.query(
      "select h.status,h.created_at,p.email actor from order_history h left join profiles p on p.id=h.actor_id where h.order_id=$1 order by h.created_at",
      [id],
    )
  ).rows;
  await db.query(
    "insert into audit_logs(actor_id,action,entity_id) values($1,'order.view',$2)",
    [user.id, id],
  );
  return {
    ...row,
    snapshot: row.snapshot ? renderData(row.snapshot, "owner") : null,
    payments,
    history,
  };
}
