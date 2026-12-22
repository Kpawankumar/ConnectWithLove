import { catalog } from "@/server/catalog";
import { notFound } from "next/navigation";
import { occasions, slugify } from "@/config/site";
import { Market } from "@/components/Market";
export default async function Category({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params,
    category = occasions.find((o) => slugify(o) === slug);
  if (!category) notFound();
  return (
    <section className="wrap">
      <h1>{category} gifts</h1>
      <Market items={await catalog()} category={category} />
    </section>
  );
}
