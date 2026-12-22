import "server-only";
import { connection } from "next/server";
import { products } from "@/data/products";
import { database } from "./core";
export async function catalog() {
  await connection();
  const { rows } = await database().query(
    "select t.code,v.version,v.price_paise,v.validity_days,v.max_photos from templates t join template_versions v on v.template_id=t.id where t.published and v.published",
  );
  return products.filter((p) =>
    rows.some(
      (r) =>
        p.id === r.code &&
        p.templateVersion === r.version &&
        p.price * 100 === r.price_paise &&
        p.maximumPhotos === r.max_photos &&
        p.validityDays === r.validity_days,
    ),
  );
}
export async function published(slug: string) {
  return (await catalog()).find(
    (p) => p.slug === slug || p.legacy.includes(slug),
  );
}
