import { business } from "@/server/business";
import { catalog } from "@/server/catalog";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { site } from "@/config/site";
import { Form } from "@/components/Form";
import { Market } from "@/components/Market";
import { Pricing, FAQ, Steps } from "@/components/Sections";
const f = site.founder;
async function Contact({ subject }: { subject: string }) {
  return <Form subject={subject} email={(await business()).SUPPORT_EMAIL} />;
}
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
  contact: { title: "Contact us", content: <Contact subject="Gift enquiry" /> },
  "custom-request": {
    title: "Custom request",
    content: (
      <>
        <p>
          Custom gifts start at ₹499. Send a short brief for a personal
          estimate. Please leave out private photos and payment details.
        </p>
        <Contact subject="Custom request" />
      </>
    ),
  },
  privacy: {
    title: "Privacy",
    content: (
      <>
        <p>
          Drafts and photos are saved privately on the server. Unpurchased
          drafts expire after 30 days of inactivity. A browser session
          identifies guests. Anyone with a gift link and any required password
          can view the gift while it is active. Request deletion from My Orders.
        </p>
        <p>
          Submitted requests and payment references are kept for support.
          Optional screenshots are private and removed after review or by
          scheduled cleanup. Preparing an email alone does not submit a request.
        </p>
      </>
    ),
  },
  terms: {
    title: "Terms of use",
    content: (
      <p>
        Use only photos and messages you have permission to share. Review the
        final price, validity and personalization before ordering. Checkout
        locks the selected content. Delivery requires verified payment. Demos
        and local simulations do not collect money.
      </p>
    ),
  },
  refund: {
    title: "Refunds",
    content: (
      <p>
        Request a refund from your order page. Our team reviews the request and
        records any completed refund. Never send a PIN or password to support.
      </p>
    ),
  },
  delivery: {
    title: "Delivery",
    content: (
      <p>
        Live demos open immediately on your device. No gift is sent from a
        preview. After verification, check your order for delivery updates.
        Validity starts at delivery or a later scheduled opening. Save your
        private guest order link.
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
  if (page === "orders") redirect("/account/orders");
  if (page === "templates" || page === "wishlist")
    return (
      <section className="wrap">
        <h1>{page === "wishlist" ? "Wishlist" : "Explore gifts"}</h1>
        <Market items={await catalog()} wishlist={page === "wishlist"} />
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
