import Link from "next/link";
import { notFound } from "next/navigation";
import { products } from "@/data/products";
import { Form } from "@/components/Form";
import { Artwork } from "@/components/Market";
export default async function Details({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params,
    p = products.find((p) => p.slug === slug);
  if (!p) notFound();
  return (
    <section className="wrap duo items-start">
      <div className="stack">
        <Artwork p={p} />
        <Link className="btn outline" href={p.preview}>
          Live Demo
        </Link>
      </div>
      <div className="stack">
        <small>
          {p.category} · ₹{p.price}
        </small>
        <h1>{p.name}</h1>
        <p>{p.description}</p>
        <strong>{p.features.join(" · ")}</strong>
        <p>
          Planned delivery · {p.deliveryType} for {p.validityDays} days
        </p>
        <h3>Customize</h3>
        <Form key={slug} product={p} />
      </div>
    </section>
  );
}
