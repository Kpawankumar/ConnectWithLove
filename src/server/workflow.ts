import { limits } from "./limits";
import { z } from "zod";
import { actor, audit } from "./orders";
import { transaction, token, requireThat, type User } from "./core";
import { settings } from "./env";

export async function progress(user: User, input: unknown) {
  requireThat(user.admin);
  const { id, action, payment, note, checked, hold, days } = z
    .object({
      id: z.uuid(),
      action: z.enum([
        "approve",
        "reject",
        "process",
        "ready",
        "publish",
        "cancel",
        "refund",
        "extend",
        "finishRevision",
        "deleteGift",
      ]),
      payment: z.uuid().optional(),
      note: z.string().trim().max(300).default(""),
      checked: z.boolean().default(false),
      hold: z.boolean().default(false),
      days: z.number().int().min(1).max(limits().validity).optional(),
    })
    .parse(input);
  return transaction(async (db) => {
    await actor(db, user.id);
    const o = (
      await db.query("select * from orders where id=$1 for update", [id])
    ).rows[0];
    requireThat(o);
    const g = (
      await db.query("select * from gifts where order_id=$1 for update", [id])
    ).rows[0];
    const valid = (...states: string[]) =>
      requireThat(
        states.includes(o.status),
        "This action is unavailable in the current state.",
        409,
      );
    const next = async (state: string) => {
      await db.query("update orders set status=$2 where id=$1", [id, state]);
      o.status = state;
    };
    async function publish() {
      if (o.status === "DELIVERED") return;
      valid("READY");
      requireThat(g && !g.disabled && o.payment_status === "paid");
      const expiry = new Date(
        Math.max(Date.now(), g.unlock_at?.getTime() || 0) +
          o.receipt.days * 86400000,
      );
      await db.query(
        "update gifts set token=$2,expires_at=$3,revoked=false where id=$1",
        [g.id, token(), expiry],
      );
      await db.query(
        "update orders set status='DELIVERED',delivered_at=now(),expires_at=$2 where id=$1",
        [id, expiry],
      );
    }
    if (action === "approve" || action === "reject") {
      const p = (
        await db.query(
          "select * from payments where order_id=$1 and id=$2 for update",
          [id, payment],
        )
      ).rows[0];
      requireThat(
        p &&
          p.amount_paise === o.total_paise &&
          p.provider ===
            (settings().CWL_MODE === "local" ? "simulation" : "upi"),
      );
      const approved = action === "approve";
      if (p.status === (approved ? "paid" : "failed")) return {};
      valid("PAYMENT_SUBMITTED");
      requireThat(p.status === "pending" && g && o.payment_status === "unpaid");
      requireThat(
        approved ? checked : !!note,
        "Confirm receipt in the actual account or give a rejection reason.",
        400,
      );
      await db.query(
        "update payments set status=$2,reviewed_by=$3,note=$4 where id=$1",
        [
          payment,
          approved ? "paid" : "failed",
          user.id,
          approved ? null : note,
        ],
      );
      await db.query("delete from payment_evidence where payment_id=$1", [
        payment,
      ]);
      if (!approved) {
        await db.query(
          "update orders set status='AWAITING_PAYMENT',expires_at=now()+interval '7 days' where id=$1",
          [id],
        );
      } else {
        await db.query("update orders set payment_status='paid' where id=$1", [
          id,
        ]);
        o.payment_status = "paid";
        await next("PAYMENT_VERIFIED");
        if (!hold) {
          await next("PROCESSING");
          await next("READY");
          await publish();
        }
      }
    } else if (action === "process") {
      valid("PAYMENT_VERIFIED");
      await next("PROCESSING");
    } else if (action === "ready") {
      valid("PROCESSING");
      await next("READY");
    } else if (action === "publish") await publish();
    else if (action === "cancel") {
      valid("AWAITING_PAYMENT");
      await next("CANCELLED");
    } else if (action === "finishRevision") {
      valid("REVISION_REQUESTED");
      await next("DELIVERED");
    } else if (action === "refund") {
      if (o.status === "REFUNDED") return {};
      valid(
        "PAYMENT_VERIFIED",
        "PROCESSING",
        "READY",
        "DELIVERED",
        "REVISION_REQUESTED",
        "EXPIRED",
      );
      requireThat(
        checked && o.payment_status === "paid" && /^[\w-]{6,60}$/.test(note),
        "Confirm the completed refund and provide its reference.",
        400,
      );
      await db.query(
        "update payments set status='refunded' where order_id=$1 and status='paid'",
        [id],
      );
      await db.query(
        "update orders set payment_status='refunded',status='REFUNDED',refund_reference=$2 where id=$1",
        [id, note.toUpperCase()],
      );
      await db.query(
        "update gifts set revoked=true,token=$2 where order_id=$1",
        [id, token()],
      );
    } else if (action === "extend") {
      valid("DELIVERED", "REVISION_REQUESTED");
      requireThat(
        g && days && g.expires_at > Date.now(),
        "Only active validity periods can be extended.",
        409,
      );
      const expiry = new Date(g.expires_at.getTime() + days * 86400000);
      requireThat(
        expiry.getTime() <=
          Math.max(o.delivered_at.getTime(), g.unlock_at?.getTime() || 0) +
            limits().validity * 86400000 +
            1000,
        "Extension exceeds the allowed validity.",
        400,
      );
      await db.query("update gifts set expires_at=$2 where order_id=$1", [
        id,
        expiry,
      ]);
      await db.query("update orders set expires_at=$2 where id=$1", [
        id,
        expiry,
      ]);
    } else if (action === "deleteGift") {
      valid(
        "DELIVERED",
        "REVISION_REQUESTED",
        "EXPIRED",
        "CANCELLED",
        "REFUNDED",
      );
      requireThat(g && checked && note === o.reference);
      const deletion = await db.query(
        "update custom_requests set status='closed',response='Gift and media removed.' where kind='deletion' and order_id=$1 and status='open'",
        [id],
      );
      requireThat(
        deletion.rowCount,
        "An open deletion request is required.",
        409,
      );
      await db.query(
        "with removed as (delete from gift_media where draft_id=$1 returning storage_path) insert into media_cleanup(storage_path,created_at) select storage_path,now()-interval '2 hours' from removed",
        [g.draft_id],
      );
      await db.query("delete from gifts where id=$1", [g.id]);
      await db.query(
        "update gift_drafts set content='{}',password_hash=null where id=$1",
        [g.draft_id],
      );
    }
    await audit(db, user, "order." + action, id);
    return {};
  });
}
