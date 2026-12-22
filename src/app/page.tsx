import { meta, Schema } from "@/server/seo";
import { settings } from "@/server/env";
import { cards, catalog } from "@/server/catalog";
import { connection } from "next/server";
import { unstable_cache } from "next/cache";
import letter from "@/templates/secret-letter/config";
import { database } from "@/server/core";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Play,
  Heart,
  Smartphone,
  ShieldCheck,
  Link2,
  QrCode,
  Mail,
  Sparkles,
} from "lucide-react";
import { occasions, slugify } from "@/config/site";
import { Stage, Envelope } from "@/components/Gift";
import { Grid } from "@/components/Market";
import { FAQ, Pricing, Steps, Reviews } from "@/components/Sections";
export async function generateMetadata() {
  await connection();
  return meta(
    "/",
    "Personalized digital gifts in India",
    "Create a birthday website with photos, a personalized love letter or an interactive invitation. Preview your surprise and share a private link or QR code.",
  );
}
const publicReviews = unstable_cache(
  async () =>
    (
      await database().query(
        "select r.approved,r.body as text,'Verified customer' as author from reviews r join orders o on o.id=r.order_id where r.approved and r.featured and o.payment_status='paid' order by r.updated_at desc limit 6",
      )
    ).rows,
  ["public-reviews"],
  { tags: ["catalog"], revalidate: 120 },
);
export default async function Home() {
  const [products, reviews] = await Promise.all([catalog(), publicReviews()]);
  const featured = products.filter((p) => p.featured);
  return (
    <>
      <Schema
        value={{
          "@type": "WebSite",
          name: "ConnectWithLove",
          url: settings().CWL_ORIGIN,
        }}
      />
      <div className="hero">
        <div className="wrap intro">
          <div className="copy">
            <span className="badge">
              <Sparkles size={16} />
              Personalized digital gifts
            </span>
            <h1>
              Some feelings
              <br />
              deserve more
              <br />
              <em>
                than a text.
                <svg viewBox="0 0 340 24" aria-hidden>
                  <path d="M4 20Q132 -8 335 12Q154 3 4 20" fill="#ff99ad" />
                </svg>
              </em>
              <svg className="doodle" viewBox="0 0 66 68" aria-hidden>
                <path
                  d="M18 57C-5 4 23 7 26 35C49 -9 75 23 18 57M48 6L53 1M56 12L64 10"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  fill="none"
                />
              </svg>
            </h1>
            <p>
              Turn your photos, memories and heartfelt messages into an
              interactive digital surprise made for someone special.
            </p>
            <div className="row">
              <Link className="btn" href="/templates">
                Explore Gifts <ArrowRight size={19} />
              </Link>
              <Link
                className="btn outline"
                href={products[0]?.preview || "/templates"}
              >
                <Play size={16} fill="currentColor" />
                Try Live Demo
              </Link>
            </div>
            <div className="perks">
              <span>
                <Smartphone />
                Mobile friendly
              </span>
              <span>
                <Link2 />
                Shareable link
              </span>
              <span>
                <ShieldCheck />
                Privacy first
              </span>
            </div>
          </div>
          <Stage photo={letter.demo.photos[0]} message={letter.message} />
        </div>
      </div>
      <section className="wrap center" id="occasions">
        <h2>
          Shop by <em>occasion</em>
        </h2>
        <div className="occasions">
          {occasions.map((o, i) => (
            <Link href={"/categories/" + slugify(o)} key={o}>
              <Image
                width={94}
                height={94}
                alt=""
                src={"/icon" + i + ".webp"}
              />
              {o}
            </Link>
          ))}
        </div>
      </section>
      <section className="wrap">
        <div className="between">
          <h2>Featured gifts</h2>
          <Link className="pink" href="/templates">
            View all →
          </Link>
        </div>
        <Grid
          items={cards(featured.length ? featured : products.slice(0, 3))}
        />
      </section>
      <Steps />
      <div className="tint">
        <section className="wrap duo">
          <div>
            <h2>
              Sealed with <em>love</em>
            </h2>
            <p>Open the envelope for a little taste of what they’ll see.</p>
          </div>
          <Envelope />
        </section>
      </div>
      <Pricing />
      <section className="wrap center">
        <h2>Why ConnectWithLove?</h2>
        <div className="benefits">
          {[Mail, Smartphone, Link2, QrCode, ShieldCheck, Heart].map(
            (Icon, i) => (
              <span key={i}>
                <Icon />
                {
                  [
                    "Personal messages",
                    "Mobile-friendly gifts",
                    "Shareable links",
                    "QR codes",
                    "Privacy-conscious design",
                    "Personalized experiences",
                  ][i]
                }
              </span>
            ),
          )}
        </div>
      </section>
      <Reviews reviews={reviews} />
      <FAQ />
      <section className="center tint">
        <h2>Make someone’s day.</h2>
        <Link href="/templates" className="btn">
          Explore Gifts <ArrowRight />
        </Link>
      </section>
    </>
  );
}
