import { unstable_cache } from "next/cache";
import { limits } from "./limits";
import type { Product } from "@/data/products";
import "server-only";
import { connection } from "next/server";
import { findProduct } from "@/data/products";
import { database } from "./core";
export function cards(items: Product[]) {
  return items.map(
    ({
      id,
      slug,
      name,
      price,
      categories,
      type,
      description,
      color,
      category,
      thumbnail,
      preview,
    }) => ({
      id,
      slug,
      name,
      price,
      categories,
      type,
      description,
      color,
      category,
      thumbnail,
      preview,
    }),
  );
}
export type Card = ReturnType<typeof cards>[number];
const publicRows = unstable_cache(
  async () => {
    const { rows } = await database()
      .query(`select t.*,v.version,v.renderer_version,v.price_paise,v.validity_days,v.max_photos,array_agg(c.name order by c.name) categories
 from templates t join template_versions v on v.template_id=t.id join template_categories tc on tc.template_id=t.id join categories c on c.id=tc.category_id
 where t.published and v.published and c.published group by t.id,v.id order by t.code`);
    return rows;
  },
  ["cwl-public-catalog"],
  { revalidate: 120, tags: ["catalog"] },
);
export async function catalog() {
  await connection();
  const rows = await publicRows();
  const { uploads: maximum, validity } = limits();
  return rows.flatMap((r) => {
    const p = findProduct(r.slug);
    if (
      !p ||
      p.id !== r.code ||
      p.templateVersion !== r.renderer_version ||
      r.validity_days > validity
    )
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
        maximumPhotos: Math.min(maximum, Number(r.max_photos)),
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
