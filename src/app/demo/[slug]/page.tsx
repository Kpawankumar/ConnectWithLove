import Link from "next/link";
import { notFound } from "next/navigation";
import { products } from "@/data/products";
import { GiftPreview } from "@/components/Gift";
export default async function Demo({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params,
    p = products.find((p) => p.slug === slug);
  if (!p) notFound();
  return (
    <section className="wrap center stack items-center">
      <h1>Live demo</h1>
      <GiftPreview key={slug} product={p} />
      <Link className="btn" href={"/templates/" + slug + "#customize"}>
        Customize · ₹{p.price}
      </Link>
    </section>
  );
}
