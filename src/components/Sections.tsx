import Link from "next/link";
import { Gift, Images, ShoppingBag, Send } from "lucide-react";
import { site } from "@/config/site";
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
                  "Explore by occasion and open a live demo.",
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
export function Pricing() {
  return (
    <section className="wrap center">
      <h2>Pricing</h2>
      <div className="plans">
        {Object.entries(site.pricing).map(([tier, price]) => (
          <Link
            key={tier}
            href={
              tier === "Custom"
                ? "/custom-request"
                : "/templates?price=" + price
            }
          >
            <h3>{tier}</h3>from <strong>₹{price}</strong>
          </Link>
        ))}
      </div>
      <p>Preview for free. Check your order for payment availability.</p>
    </section>
  );
}
const faq = [
  [
    "How soon will my gift arrive?",
    "Previews open immediately. Delivery by link and QR code is planned. We’ll confirm timing before accepting orders.",
  ],
  [
    "How much does a gift cost?",
    "Templates start at ₹49. Custom designs start at ₹499.",
  ],
  [
    "Which photos can I use?",
    "Choose JPG, PNG or WebP photos you have permission to share. Each gift lists its photo limit.",
  ],
  [
    "Can I include music?",
    "Tap Play music to hear the sample melody. Song uploads aren’t available yet.",
  ],
  [
    "Are my memories private?",
    "Your draft and uploads are saved privately. Keep guest order links safe. Add a password before checkout to limit gift access.",
  ],
  [
    "How long is a gift valid?",
    "Planned validity ranges from 7 to 180 days. See each design for details. Drafts remain available for 30 days after saving.",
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
export function FAQ() {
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
