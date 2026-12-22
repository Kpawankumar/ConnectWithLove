import { meta, Crumbs } from "@/server/seo";
import { cards, catalog } from "@/server/catalog";
import { notFound } from "next/navigation";
import { occasions, slugify } from "@/config/site";
import { Market } from "@/components/Market";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params,
    category = occasions.find((o) => slugify(o) === slug);
  if (!category) return {};
  const names = (await catalog())
    .filter((p) => p.categories.includes(category))
    .map((p) => p.name)
    .slice(0, 3);
  return meta(
    "/categories/" + slug,
    category + " gifts",
    "Explore " +
      category.toLowerCase() +
      " surprises" +
      (names.length ? " including " + names.join(", ") : "") +
      ". Try a live preview and personalize your favourite.",
  );
}
export default async function Category({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params,
    category = occasions.find((o) => slugify(o) === slug);
  if (!category) notFound();
  return (
    <>
      <Crumbs name={category} shop />
      <section className="wrap">
        <h1>{category} gifts</h1>
        <Market items={cards(await catalog())} category={category} />
      </section>
    </>
  );
}
