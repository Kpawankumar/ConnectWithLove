import Link from "next/link";
import { Gift, Images, ShoppingBag, Send } from "lucide-react";
import { catalog } from "@/server/catalog";
import { limits } from "@/server/limits";
export function Steps() {
  return (
    <section className="wrap center">
      <h2>How it works</h2>
      <div className="steps">
        {[Gift, Images, ShoppingBag, Send].map((Icon, i) => (
          <div key={i}>
            <Icon />
            <h3>
              {
                [
                  "Choose a gift",
                  "Personalize your memories",
                  "Complete your order",
                  "Share the surprise",
                ][i]
              }
            </h3>
            <p>
              {
                [
                  "Preview a gift, then choose Personalize.",
                  "Add a name, photos and your own words.",
                  "Review your preview and save an unpaid order.",
                  "Share your link or QR code after payment verification.",
                ][i]
              }
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
export async function Pricing() {
  const prices = Array.from(
    new Set((await catalog()).map((p) => p.price)),
  ).sort((a, b) => a - b);
  const tiers = prices.filter((_, i) =>
    [
      0,
      Math.floor(prices.length / 3),
      Math.floor((2 * prices.length) / 3),
      prices.length - 1,
    ].includes(i),
  );

  return (
    <section className="wrap center">
      <h2>Pricing</h2>
      <div className="plans">
        {[...tiers.map((price) => ["Up to", price]), ["Custom", 499]].map(
          ([tier, price]) => (
            <Link
              key={tier + String(price)}
              href={
                tier === "Custom"
                  ? "/custom-request"
                  : "/templates?price=" + price
              }
            >
              <h3>{tier}</h3>
              {tier === "Custom" && "from "} <strong>₹{price}</strong>
            </Link>
          ),
        )}
      </div>
      <p>Preview for free. Check your order for payment availability.</p>
    </section>
  );
}
export function FAQ() {
  const faq = [
    [
      "How soon will my gift arrive?",
      "Previews open immediately. After manual payment verification, open your order for the gift link and QR code.",
    ],
    [
      "How much does a gift cost?",
      "See the current price on each design. Custom designs start at ₹499.",
    ],
    [
      "Which photos can I use?",
      "Choose JPG, PNG or WebP photos you have permission to share. Each gift lists its photo limit.",
    ],
    [
      "Can I include music?",
      "Choose a melody in Design. Both New Year gifts also support your own MP3s and song dedications. The recipient taps Play music to listen.",
    ],
    [
      "Are my memories private?",
      "Your draft and uploads are saved privately. Keep guest order links safe. Add a password before checkout to limit gift access.",
    ],
    [
      "How long is a gift valid?",
      `Each design lists its validity. Drafts remain available for ${limits().draftDays} days after saving.`,
    ],
    [
      "Can I edit a gift?",
      "Use Edit in the preview to change your note and photos before creating an order.",
    ],
    [
      "How do payments work?",
      "Check your order for available options. Each payment requires manual verification. Demos are free.",
    ],
    [
      "Can I get a refund?",
      "There’s no charge for a preview. Contact us if you see an unexpected charge. Request a refund from your order page.",
    ],
  ];
  return (
    <section className="wrap faq">
      <h2>Frequently asked questions</h2>
      {faq.map(([q, a]) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </section>
  );
}
export function Reviews({
  reviews,
}: {
  reviews: { approved: boolean; text: string; author: string }[];
}) {
  const live = reviews.filter((r) => r.approved);
  return live.length ? (
    <section className="wrap">
      <h2>Gift stories</h2>
      {live.map((r) => (
        <blockquote key={r.text}>
          {r.text} — {r.author}
        </blockquote>
      ))}
    </section>
  ) : null;
}
