import type { MetadataRoute } from "next";
import { catalog } from "@/server/catalog";
import { pages } from "@/server/seo";
import { settings } from "@/server/env";
import { occasions, slugify } from "@/config/site";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await catalog();
  const paths = [
    "",
    ...Object.keys(pages),
    ...occasions
      .filter((o) => products.some((p) => p.categories.includes(o)))
      .map((o) => "categories/" + slugify(o)),
    ...products.flatMap((p) => ["templates/" + p.slug, "demo/" + p.slug]),
  ];
  return paths.map((path) => ({ url: settings().CWL_ORIGIN + "/" + path }));
}
