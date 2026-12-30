import { onStorefront } from "@/data/products";
import { meta, Schema, Crumbs } from "@/server/seo";
import { cards, published, catalog } from "@/server/catalog";
import { settings } from "@/server/env";
import { notFound } from "next/navigation";
import { Artwork } from "@/components/Market";
import Link from "next/link";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const p = await published((await params).slug);
  if (p && !onStorefront(p.slug))
    return { title: p.name, robots: { index: false, follow: false } };
  return p
    ? meta("/templates/" + p.slug, p.name, p.description, p.thumbnail)
    : {};
}
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params,
    products = await catalog(),
    p = await published(slug);
  if (!p) notFound();
  if (p.slug.startsWith("new-year")) {
    const editions = products
      .filter((item) => item.slug.startsWith("new-year"))
      .sort((a, b) => a.price - b.price);
    return (
      <section className="wrap center">
        <h1>Choose your New Year gift</h1>
        <p>
          Both include the countdown, photo scrapbook, sealed letter and
          fireworks.
        </p>
        <div className="editions">
          {editions.map((item) => (
            <article key={item.id}>
              <h2>{item.slug === "new-year" ? "Premium" : "Classic"}</h2>
              <strong>₹{item.price}</strong>
              <p>
                {item.slug === "new-year"
                  ? "Watch roses bloom and birds form a heart in full screen. A garden of flowers turns into your full-screen photo."
                  : "A shorter celebration with your photos and a personal message."}
              </p>
              <p>
                Up to {item.maximumPhotos} photos · {item.validityDays} days of
                access
              </p>
              <Link className="btn" href={"/customize/" + item.slug}>
                Personalize {item.slug === "new-year" ? "Premium" : "Classic"}
              </Link>
              <Link className="pink" href={item.preview}>
                Preview {item.slug === "new-year" ? "Premium" : "Classic"}
              </Link>
            </article>
          ))}
        </div>
        <p>Private link and QR code after payment verification.</p>
      </section>
    );
  }

  return (
    <>
      <Crumbs name={p.name} shop />
      <Schema
        value={{
          "@type": "Product",
          name: p.name,
          description: p.description,
          sku: p.id,
          image: settings().CWL_ORIGIN + p.thumbnail,
          offers: {
            "@type": "Offer",
            priceCurrency: "INR",
            price: p.price,
            url: settings().CWL_ORIGIN + "/templates/" + p.slug,
          },
        }}
      />
      <section className="wrap duo items-start">
        <div className="stack">
          <Artwork p={cards([p])[0]} href={p.preview} />
          <Link className="btn outline" href={p.preview}>
            Preview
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
            Delivery after verification · {p.deliveryType}. Edit your draft
            until checkout. Request later changes from My Orders.
          </p>
          <Link className="btn" href={"/customize/" + p.slug}>
            Personalize
          </Link>
        </div>
      </section>
    </>
  );
}
