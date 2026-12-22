import type { Metadata } from "next";
import Link from "next/link";
import { settings } from "./env";
import { guides } from "@/config/landing";
import { policies } from "@/config/policies";
export const pages: Record<string, [string, string]> = {
  templates: [
    "Explore personalized digital gifts",
    "Compare interactive gifts, prices, photo limits and live previews. Make a birthday surprise, a digital love letter or a QR code gift.",
  ],
  about: [
    "About ConnectWithLove",
    "Meet the founder in Alwar, India and learn why we build interactive gifts around your own words and photographs.",
  ],
  pricing: [
    "Digital gift prices",
    "Browse prices in rupees, compare personalized websites and request an estimate for a custom design.",
  ],
  faq: [
    "Gift questions and answers",
    "Find answers about photos, music, gift passwords, order changes and payment verification.",
  ],
  "how-it-works": [
    "How digital gifting works",
    "Choose a design, add memories, review your gift and share a personal link or QR code.",
  ],
  contact: [
    "Contact gift support",
    "Ask about a design, your order, access to a gift or a privacy request.",
  ],
  "custom-request": [
    "Request a custom gift website",
    "Tell us your occasion, budget and preferred delivery date for a custom digital surprise.",
  ],
  ...Object.fromEntries(
    Object.entries(policies).map(([k, v]) => [
      k,
      [v.title, v.sections[0][1].slice(0, 150)],
    ]),
  ),
  ...Object.fromEntries(
    Object.entries(guides).map(([k, v]) => [k, [v.title, v.intro]]),
  ),
};
export const indexable = () =>
  settings().CWL_MODE === "local" || process.env.CWL_INDEXING === "true";
export function meta(
  path: string,
  title: string,
  description: string,
  image = "/social.jpg",
): Metadata {
  const origin = settings().CWL_ORIGIN,
    url = origin + path,
    name = title + " | ConnectWithLove";
  return {
    title: name,
    description,
    alternates: { canonical: url },
    robots: { index: indexable(), follow: indexable() },
    openGraph: {
      type: "website",
      siteName: "ConnectWithLove",
      locale: "en_IN",
      url,
      title: name,
      description,
      images: [origin + image],
    },
    twitter: {
      card: "summary_large_image",
      title: name,
      description,
      images: [origin + image],
    },
  };
}
export function Schema({ value }: { value: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({
          "@context": "https://schema.org",
          ...value,
        }).replaceAll("<", "\\u003c"),
      }}
    />
  );
}
export function Crumbs({
  name,
  shop = false,
}: {
  name: string;
  shop?: boolean;
}) {
  return (
    <div className="wrap crumbs" aria-label="Breadcrumb" role="navigation">
      <Link href="/">Home</Link> /{" "}
      {shop && (
        <>
          <Link href="/templates">Gifts</Link> /{" "}
        </>
      )}
      <span aria-current="page">{name}</span>
    </div>
  );
}
