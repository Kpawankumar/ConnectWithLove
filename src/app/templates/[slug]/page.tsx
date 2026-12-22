import { notFound } from "next/navigation";
import { catalog } from "@/server/catalog";
import { Artwork, Grid } from "@/components/Market";
import Link from "next/link";
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params,
    products = await catalog(),
    p = products.find(
      (item) => item.slug === slug || item.legacy.includes(slug),
    );
  if (!p) notFound();
  const related = products.filter(
    (item) =>
      item.id !== p.id && item.categories.some((c) => p.categories.includes(c)),
  );
  return (
    <>
      <section className="wrap duo items-start">
        <div className="stack">
          <Artwork p={p} href={p.preview} />
          <Link className="btn outline" href={p.preview}>
            Live Demo
          </Link>
        </div>
        <div className="stack">
          <small>
            {p.categories.join(" · ")} · {p.id}
          </small>
          <h1>{p.name}</h1>
          <h3>₹{p.price}</h3>
          <p>{p.description}</p>
          <strong>{p.features.join(" · ")}</strong>
          <p>
            Up to {p.maximumPhotos} photos · {p.validityDays} days of access
          </p>
          <p>
            Personalize names, message, photos and captions
            {p.demo.specialDate ? ", date" : ""}
            {p.demo.timelineEvents.length ? ", schedule or milestones" : ""}
            {p.demo.reasons.length ? ", hidden notes" : ""}
            {p.demo.questions.length ? ", quiz" : ""}
            {p.demo.venue ? ", venue and directions" : ""}.
          </p>
          <p>
            Planned delivery · {p.deliveryType}. Edit your draft until checkout.
            Request later changes from My Orders.
          </p>
          <Link className="btn" href={"/customize/" + p.slug}>
            Customize
          </Link>
        </div>
      </section>
      <section className="wrap">
        <h2>Related gifts</h2>
        <Grid
          items={(related.length
            ? related
            : products.filter((item) => item.id !== p.id)
          ).slice(0, 3)}
        />
      </section>
    </>
  );
}
