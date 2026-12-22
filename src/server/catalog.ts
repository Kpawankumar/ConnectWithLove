import "server-only";
import { connection } from "next/server";
import { findProduct } from "@/data/products";
import { database } from "./core";
export async function catalog() {
  await connection();
  const { rows } = await database()
    .query(`select t.*,v.version,v.renderer_version,v.price_paise,v.validity_days,v.max_photos,array_agg(c.name order by c.name) categories
 from templates t join template_versions v on v.template_id=t.id join template_categories tc on tc.template_id=t.id join categories c on c.id=tc.category_id
 where t.published and v.published and c.published group by t.id,v.id order by t.code`);
  return rows.flatMap((r) => {
    const p = findProduct(r.slug);
    if (!p || p.id !== r.code || p.templateVersion !== r.renderer_version)
      return [];
    const categories: string[] = r.categories.includes(p.category)
      ? [
          p.category,
          ...r.categories.filter((name: string) => name !== p.category),
        ]
      : r.categories;
    return [
      {
        ...p,
        name: String(r.name),
        description: String(r.description),
        price: r.price_paise / 100,
        maximumPhotos: Number(r.max_photos),
        validityDays: Number(r.validity_days),
        categories,
        category: categories[0],
        thumbnail: String(r.preview || p.thumbnail),
        featured: Boolean(r.featured),
        demo: { ...p.demo, occasion: categories[0] },
      },
    ];
  });
}
export async function published(slug: string) {
  return (await catalog()).find(
    (p) => p.slug === slug || p.legacy.includes(slug),
  );
}
