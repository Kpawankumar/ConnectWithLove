import { z } from "zod";
import { current, database, equal, requireThat, sign } from "@/server/core";
import { accessGift } from "@/server/gifts";
import { readMedia } from "@/server/storage";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const headers = {
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "noindex",
    "Cross-Origin-Resource-Policy": "same-origin",
  };
  try {
    const id = z.uuid().parse((await params).id),
      q = new URL(req.url).searchParams,
      scope = q.get("scope"),
      exp = q.get("exp");
    requireThat(
      (scope === "owner" || scope === "gift") && Number(exp) > Date.now(),
    );
    const media = (
      await database().query(
        "select m.*,d.locked,d.expires_at,g.token from gift_media m join gift_drafts d on m.draft_id=d.id left join gifts g on g.draft_id=d.id where m.id=$1",
        [id],
      )
    ).rows[0];
    requireThat(
      media &&
        equal(
          sign([id, scope === "owner" ? "owner" : media.token, exp].join(":")),
          q.get("sig") || "",
        ),
    );
    if (scope === "owner") {
      const user = await current();
      requireThat(
        user &&
          (user.id === media.owner_id || user.admin) &&
          (media.locked || media.expires_at > Date.now()),
      );
    } else {
      const gift = await accessGift(media.token);
      requireThat(
        gift.draft_id === media.draft_id && gift.snapshot.photos.includes(id),
      );
    }
    return new Response(new Uint8Array(await readMedia(media.storage_path)), {
      headers: { ...headers, "Content-Type": "image/webp" },
    });
  } catch {
    return new Response(null, { status: 404, headers });
  }
}
