import { limits } from "./limits";
import { z } from "zod";
import { requireThat, database, transaction, type User } from "./core";
import { business, businessSchema, collection } from "./business";
import { privateOrder, audit } from "./orders";
import { progress } from "./workflow";
import { findProduct, products } from "@/data/products";
import { occasions } from "@/config/site";
const reports = {
  orders:
    "select id,reference,customer_name,email,status,payment_status,total_paise,created_at from orders",
  payments:
    "select p.id,o.reference as order_ref,p.order_id,p.reference,p.status,p.provider,p.amount_paise,p.created_at from payments p join orders o on o.id=p.order_id",
  templates:
    "select t.id,t.code,t.name,v.price_paise,v.version,case when t.published then 'active' else 'inactive' end status,t.featured,t.created_at from templates t join template_versions v on t.id=v.template_id and v.published",
  customers:
    "select p.id,p.display_name,p.email,case when p.guest then 'guest' else 'registered' end status,count(o.id) orders,p.created_at from profiles p left join orders o on p.id=o.owner_id group by p.id",
  gifts:
    "select g.id,o.reference,g.order_id,o.email,g.snapshot->>'recipientName' recipient,case when g.disabled then 'disabled' when g.revoked then 'revoked' when g.expires_at<now() then 'expired' else o.status end status,g.expires_at,g.created_at from gifts g join orders o on o.id=g.order_id",
  media:
    "select m.id,p.email,m.bytes,i.order_id,case when d.locked then 'ordered' else 'draft' end status,m.created_at from gift_media m join profiles p on p.id=m.owner_id join gift_drafts d on m.draft_id=d.id left join order_items i on i.draft_id=d.id",
  reviews:
    "select r.id,t.name,r.order_id,r.rating,r.body,case when r.rejected then 'rejected' when r.approved then 'approved' else 'pending' end status,r.featured,r.created_at from reviews r join templates t on t.id=r.template_id",
  coupons:
    "select c.id,c.code,c.percent,c.amount_paise,c.min_paise,c.max_uses,t.code product,c.expires_at,case when c.expires_at<=now() then 'expired' when c.enabled then 'active' else 'inactive' end status,c.created_at from discount_codes c left join templates t on t.id=c.template_id",
  requests:
    "select r.id,r.order_id,r.kind,r.body,r.details,r.status,r.response,coalesce(o.email,r.details->>'email') email,r.created_at from custom_requests r left join orders o on o.id=r.order_id",
  messages:
    "select id,name,email,body,status,response,created_at from contact_messages",
  "audit-logs":
    "select a.id,p.email,a.action,a.entity_id,a.created_at from audit_logs a left join profiles p on p.id=a.actor_id",
};
async function metrics() {
  const db = database();
  const stats = (
    await db.query(`select count(*) orders,coalesce(sum(total_paise) filter(where payment_status='paid'),0) revenue_paise,
 count(*) filter(where status in ('AWAITING_PAYMENT','PAYMENT_SUBMITTED')) pending_payments,
 coalesce(round(avg(total_paise) filter(where payment_status='paid')),0) average_paise,
 coalesce(sum(total_paise) filter(where payment_status='refunded'),0) refunds_paise,
 (select count(*) from custom_requests where status='open') pending_requests,
 (select coalesce(sum(bytes),0) from gift_media)+(select coalesce(sum(octet_length(image)),0) from payment_evidence) storage_bytes,
 (select count(*) from gifts g join orders o on g.order_id=o.id where o.status in ('DELIVERED','REVISION_REQUESTED') and not g.disabled and not g.revoked and g.expires_at>now() and coalesce(g.unlock_at,now())<=now()) active_gifts,
 (select count(*) from gifts g join orders o on g.order_id=o.id where o.status in ('DELIVERED','REVISION_REQUESTED') and not g.disabled and not g.revoked and g.expires_at between now() and now()+interval '7 days') expiring_in_week from orders`)
  ).rows[0];
  const rows = (
    await db.query(
      "select t.id,t.name,count(o.id) as orders,count(o.id) filter(where o.payment_status='paid') verified,coalesce(sum(o.total_paise) filter(where o.payment_status='paid'),0) revenue_paise from templates t join template_versions v on v.template_id=t.id left join order_items i on i.version_id=v.id left join orders o on i.order_id=o.id group by t.id order by verified desc,orders desc,t.name",
    )
  ).rows;
  return { stats, rows };
}
export async function admin(user: User, input: unknown) {
  requireThat(user.admin);
  const { area, id, page, q, status, exportCsv } = z
    .object({
      area: z.string(),
      id: z.uuid().optional(),
      page: z.number().int().min(1).max(100000).default(1),
      q: z.string().max(100).default(""),
      status: z.string().max(48).default(""),
      exportCsv: z.boolean().default(false),
    })
    .parse(input);
  const db = database();
  if (area === "analytics" || area === "overview") return metrics();
  if (area === "settings") {
    const config = await business();
    return { config, live: collection(config) };
  }
  if (id && area === "orders") return { order: await privateOrder(user, id) };
  if (id && area === "templates") {
    const template = (
      await db.query(
        "select t.*,array(select c.name from template_categories tc join categories c on c.id=tc.category_id where tc.template_id=t.id) categories from templates t where t.id=$1",
        [id],
      )
    ).rows[0];
    requireThat(template);
    const versions = (
      await db.query(
        "select * from template_versions where template_id=$1 order by version desc",
        [id],
      )
    ).rows;
    return { template, versions, defaultDays: (await business()).defaultDays };
  }
  requireThat(Object.hasOwn(reports, area));
  const query = reports[area as keyof typeof reports];
  const rows = (
    await db.query(
      `select a.*,count(*) over() as _total from (${query}) a where ($1='' or to_jsonb(a)::text ilike '%'||$1||'%') and ($2='' or lower(to_jsonb(a)->>'status')=lower($2)) order by created_at desc,id limit $3 offset $4`,
      [
        q,
        status,
        exportCsv && area === "orders" ? null : 12,
        exportCsv ? 0 : (page - 1) * 12,
      ],
    )
  ).rows;
  if (exportCsv)
    await db.query(
      "insert into audit_logs(actor_id,action) values($1,'orders.export')",
      [user.id],
    );
  return { rows, total: Number(rows[0]?._total || 0) };
}
const money = z.number().int().positive().max(100000000);
export async function changeAdmin(user: User, input: Record<string, unknown>) {
  requireThat(user.admin);
  const op = z
    .enum([
      "workflow",
      "template",
      "coupon",
      "couponState",
      "review",
      "message",
      "request",
      "settings",
    ])
    .parse(input.op);
  if (op === "workflow") return progress(user, input);
  return transaction(async (db) => {
    let id = ["settings", "coupon"].includes(op)
      ? undefined
      : z.uuid().parse(input.id);
    let action: string = op;
    if (op === "settings") {
      const c = businessSchema.parse(input.config);
      requireThat(
        c.defaultDays <= limits().validity,
        "Default validity exceeds the configured limit.",
        400,
      );
      requireThat(
        input.confirm === "SAVE SETTINGS",
        "Confirm the business settings.",
        400,
      );
      const prev = await business();
      if (
        c.UPI_ID !== prev.UPI_ID ||
        c.UPI_PAYEE_NAME !== prev.UPI_PAYEE_NAME ||
        c.PAYMENT_ENABLED !== prev.PAYMENT_ENABLED
      ) {
        requireThat(
          input.paymentConfirm === "CONFIRM UPI",
          "Confirm UPI changes separately.",
          400,
        );
        action =
          "settings.payment." + (c.PAYMENT_ENABLED ? "enabled" : "disabled");
      }
      await db.query(
        "insert into site_settings(key,value) values('business',$1) on conflict(key) do update set value=excluded.value",
        [c],
      );
    } else if (op === "template") {
      const f = z
        .object({
          name: z.string().trim().min(1).max(100),
          description: z.string().trim().min(1).max(500),
          categories: z.array(z.enum(occasions)).min(1),
          preview: z.string(),
          price: money,
          photos: z.number().int().positive(),
          days: z.number().int().min(1).max(limits().validity),
          published: z.boolean(),
          featured: z.boolean(),
          version: z.number().int().optional(),
        })
        .parse(input);
      const t = (
        await db.query("select * from templates where id=$1 for update", [id])
      ).rows[0];
      const p = t && findProduct(t.slug);
      requireThat(
        p &&
          products.some((x) => x.thumbnail === f.preview) &&
          f.photos <= Math.min(limits().uploads, p.maximumPhotos),
        "Use a registry preview and supported photo count.",
        400,
      );
      const versions = (
        await db.query(
          "select * from template_versions where template_id=$1 order by version desc",
          [id],
        )
      ).rows;
      await db.query(
        "update templates set name=$2,description=$3,preview=$4,published=$5,featured=$6 where id=$1",
        [id, f.name, f.description, f.preview, f.published, f.featured],
      );
      await db.query("delete from template_categories where template_id=$1", [
        id,
      ]);
      await db.query(
        "insert into template_categories(template_id,category_id) select $1,id from categories where name=any($2::text[])",
        [id, f.categories],
      );
      const v = versions.find((r) => r.published);
      if (
        f.version ||
        v.price_paise !== f.price ||
        v.validity_days !== f.days ||
        v.max_photos !== f.photos
      ) {
        await db.query(
          "update template_versions set published=false where template_id=$1",
          [id],
        );
        if (f.version) {
          const old = versions.find((r) => r.version === f.version);
          requireThat(
            old &&
              old.renderer_version === p.templateVersion &&
              old.validity_days <= limits().validity &&
              old.max_photos <= limits().uploads,
            "This version exceeds the available design or server limits.",
            400,
          );
          await db.query(
            "update template_versions set published=true where id=$1",
            [old.id],
          );
        } else
          await db.query(
            "insert into template_versions(template_id,version,renderer_version,price_paise,validity_days,max_photos,published) values($1,$2,$3,$4,$5,$6,true)",
            [
              id,
              versions[0].version + 1,
              p.templateVersion,
              f.price,
              f.days,
              f.photos,
            ],
          );
      }
    } else if (op === "coupon") {
      const f = z
        .object({
          code: z
            .string()
            .trim()
            .toUpperCase()
            .regex(/^[A-Z0-9_-]{3,32}$/),
          type: z.enum(["fixed", "percent"]),
          amount: money,
          minimum: z.number().int().nonnegative().max(100000000),
          uses: z.number().int().positive().max(1000000),
          expires: z.iso.datetime(),
          product: z.string(),
        })
        .parse(input);
      requireThat(
        (f.type === "fixed" || f.amount < 100) &&
          Date.parse(f.expires) > Date.now(),
        "Use a future date and a percentage below 100.",
        400,
      );
      const product = f.product
        ? (
            await db.query("select id from templates where code=$1", [
              f.product,
            ])
          ).rows[0]
        : null;
      requireThat(!f.product || product);
      id = (
        await db.query(
          "insert into discount_codes(code,percent,amount_paise,min_paise,max_uses,expires_at,template_id,enabled) values($1,$2,$3,$4,$5,$6,$7,true) returning id",
          [
            f.code,
            f.type === "percent" ? f.amount : null,
            f.type === "fixed" ? f.amount : null,
            f.minimum,
            f.uses,
            f.expires,
            product?.id,
          ],
        )
      ).rows[0].id;
    } else if (op === "couponState") {
      const enabled = z.boolean().parse(input.enabled);
      await db.query("update discount_codes set enabled=$2 where id=$1", [
        id,
        enabled,
      ]);
      action += enabled ? ".enable" : ".disable";
    } else if (op === "review") {
      const state = z.enum(["approve", "reject", "feature"]).parse(input.state);
      await db.query(
        "update reviews set approved=$2,rejected=$3,featured=$4 where id=$1",
        [id, state !== "reject", state === "reject", state === "feature"],
      );
      action += "." + state;
    } else {
      const response = z.string().trim().min(1).max(1000).parse(input.response);
      const table = op === "message" ? "contact_messages" : "custom_requests";
      requireThat(
        (
          await db.query(
            "update " +
              table +
              " set response=$2,status='closed' where id=$1 and status='open'",
            [id, response],
          )
        ).rowCount,
      );
    }
    await audit(db, user, action, id);
    return {};
  });
}
