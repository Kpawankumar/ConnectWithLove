import { z } from "zod";
import { current, transaction, requireThat, database, type User } from "./core";
import { actor } from "./orders";
export async function support(input: unknown) {
  const info = z
    .object({
      name: z.string().trim().min(1).max(80),
      email: z.email().max(254),
      message: z.string().trim().min(3).max(3000),
      custom: z.boolean(),
    })
    .parse(input);
  const user = await current();
  if (info.custom) {
    const details = z
      .object({
        occasion: z.string().trim().min(1).max(100),
        delivery: z.iso.date(),
        budget: z.number().positive().max(1000000),
        notes: z.string().max(1000),
      })
      .parse(input);
    requireThat(
      details.delivery >=
        new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" }),
      "Choose a current or future date.",
      400,
    );
    await database().query(
      "insert into custom_requests(owner_id,kind,body,details) values($1,'custom',$2,$3)",
      [
        user?.id,
        info.message,
        {
          name: info.name,
          email: info.email,
          occasion: details.occasion,
          delivery: details.delivery,
          notes: details.notes,
          budget_paise: Math.round(details.budget * 100),
        },
      ],
    );
  } else
    await database().query(
      "insert into contact_messages(owner_id,name,email,body) values($1,$2,$3,$4)",
      [user?.id, info.name, info.email, info.message],
    );
  return {};
}
export async function requestHelp(user: User, input: unknown) {
  const { id, kind, message, rating } = z
    .object({
      id: z.uuid(),
      kind: z.enum(["change", "deletion", "refund", "review"]),
      message: z.string().trim().min(1).max(2000),
      rating: z.number().int().min(1).max(5).optional(),
    })
    .parse(input);
  return transaction(async (db) => {
    const o = (
      await db.query(
        "select * from orders where id=$1 and owner_id=$2 for update",
        [id, user.id],
      )
    ).rows[0];
    requireThat(o);
    if (kind === "review") {
      requireThat(o.payment_status === "paid" && o.delivered_at && rating);
      await db.query(
        "insert into reviews(owner_id,order_id,template_id,rating,body) select $1,$2,v.template_id,$3,$4 from order_items i join template_versions v on i.version_id=v.id where i.order_id=$2",
        [user.id, id, rating, message],
      );
      return {};
    }
    if (kind === "change") {
      requireThat(
        o.status === "DELIVERED" && o.expires_at > Date.now(),
        "Revisions require an active delivered order.",
        409,
      );
      await actor(db, user.id);
      await db.query(
        "update orders set status='REVISION_REQUESTED' where id=$1",
        [id],
      );
    }
    if (kind === "refund")
      requireThat(
        o.payment_status === "paid",
        "Only paid orders can be refunded.",
        409,
      );
    await db.query(
      "insert into custom_requests(owner_id,order_id,kind,body) values($1,$2,$3,$4)",
      [user.id, id, kind, message],
    );
    return {};
  });
}
