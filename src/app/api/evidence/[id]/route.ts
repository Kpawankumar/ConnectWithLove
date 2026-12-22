import { current, database } from "@/server/core";
import { z } from "zod";
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await current();
  const { id } = await params;
  if (!user?.admin || !z.uuid().safeParse(id).success)
    return new Response(null, { status: 404 });
  const { rows } = await database().query(
    "select image from payment_evidence where payment_id=$1 and expires_at>now()",
    [id],
  );
  if (!rows.length) return new Response(null, { status: 404 });
  await database().query(
    "insert into audit_logs(actor_id,action,entity_id) values($1,'evidence.view',$2)",
    [user.id, id],
  );
  return new Response(new Uint8Array(rows[0].image), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "same-origin",
    },
  });
}
