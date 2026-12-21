import Link from "next/link";
import { notFound } from "next/navigation";
import { site } from "@/config/site";
import { Form } from "@/components/Form";
import { Market } from "@/components/Market";
import { Pricing, FAQ, Steps } from "@/components/Sections";
const f = site.founder;
const pages: Record<string, { title: string; content: React.ReactNode }> = {
  about: {
    title: "About ConnectWithLove",
    content: (
      <>
        <p>{site.tagline}</p>
        <p>
          A chat message can get buried by tomorrow. A gift page gives a
          favourite photograph, a melody and the words you’ve been saving a
          place of their own.
        </p>
        <p>
          Based in {f.location}, founder {f.name} is a {f.education}. His
          background in {f.background} helps him build gifts that open in a
          phone browser without an app.
        </p>
        <div className="row">
          {Object.entries(f.social).map(([name, url]) => (
            <a key={name} className="pink" href={url}>
              {name}
            </a>
          ))}
        </div>
      </>
    ),
  },
  orders: {
    title: "My Orders",
    content: (
      <p>
        {site.features.localDemo && "Local demo · "}Ordering is coming soon.
        Previews are temporary and won’t create an order. Save a template to
        your{" "}
        <Link className="pink" href="/wishlist">
          wishlist
        </Link>{" "}
        to revisit it.
      </p>
    ),
  },
  contact: { title: "Contact us", content: <Form subject="Gift enquiry" /> },
  "custom-request": {
    title: "Custom request",
    content: (
      <>
        <p>
          Custom gifts start at ₹499. Send a short brief for a personal
          estimate. Please leave out private photos and payment details.
        </p>
        <Form subject="Custom request" />
      </>
    ),
  },
  privacy: {
    title: "Privacy",
    content: (
      <>
        <p>
          Your gift photos and messages stay in browser memory during a preview.
          We don’t upload them. Wishlist IDs stay in local storage until you
          remove each heart or clear site data.
        </p>
        <p>
          Email drafts open in your email app. If you send one, the address and
          message reach us so we can reply. Contact us with privacy or deletion
          requests.
        </p>
      </>
    ),
  },
  terms: {
    title: "Terms of use",
    content: (
      <p>
        This preview lets you try designs for personal use. Use only photos and
        messages you have permission to share. Prices and validity are
        indicative until checkout launches. No purchase or delivery agreement is
        created by a demo or email draft.
      </p>
    ),
  },
  refund: {
    title: "Refunds",
    content: (
      <p>
        We don’t take payments during the preview. If someone requests payment
        on our behalf, contact us before proceeding. We’ll publish refund and
        cancellation terms before accepting orders.
      </p>
    ),
  },
  delivery: {
    title: "Delivery",
    content: (
      <p>
        Live demos open immediately on your device. No gift is sent from a
        preview. We plan to provide a shareable link and QR code with 7 to 180 days of
        access. Timing and validity will be confirmed before checkout.
      </p>
    ),
  },
};
export default async function Page({
  params,
}: {
  params: Promise<{ page: string }>;
}) {
  const { page } = await params;
  if (page === "templates" || page === "wishlist")
    return (
      <section className="wrap">
        <h1>{page === "wishlist" ? "Wishlist" : "Explore gifts"}</h1>
        <Market wishlist={page === "wishlist"} />
      </section>
    );
  if (["pricing", "faq", "how-it-works"].includes(page))
    return (
      <>
        <h1 className="sr-only">{page}</h1>
        {page === "pricing" ? (
          <Pricing />
        ) : page === "faq" ? (
          <FAQ />
        ) : (
          <Steps />
        )}
        <div className="center pb-16">
          <Link
            className="btn"
            href={page === "faq" ? "/contact" : "/templates"}
          >
            {page === "faq" ? "Contact us" : "Explore Gifts"}
          </Link>
        </div>
      </>
    );
  if (!Object.hasOwn(pages, page)) notFound();
  const { title, content } = pages[page];
  return (
    <section className="wrap narrow stack">
      <h1>{title}</h1>
      {content}
      {page !== "contact" && (
        <Link className="pink" href="/contact">
          Contact us →
        </Link>
      )}
    </section>
  );
}
