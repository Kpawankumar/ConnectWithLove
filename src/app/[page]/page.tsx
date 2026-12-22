import { policies } from "@/config/policies";
import { guides } from "@/config/landing";
import { pages as seoPages, meta, Crumbs } from "@/server/seo";
import { limits } from "@/server/limits";
import { cards, catalog } from "@/server/catalog";
import { publicBusiness } from "@/server/business";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { site } from "@/config/site";
import { Form } from "@/components/Form";
import { Grid, Market } from "@/components/Market";
import { Pricing, FAQ, Steps } from "@/components/Sections";
const f = site.founder;
async function Contact({ subject }: { subject: string }) {
  return (
    <Form subject={subject} email={(await publicBusiness()).SUPPORT_EMAIL} />
  );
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
};
export async function generateMetadata({
  params,
}: {
  params: Promise<{ page: string }>;
}) {
  const { page } = await params;
  if (!Object.hasOwn(seoPages, page)) return {};
  return meta("/" + page, ...seoPages[page]);
}
export default async function Page({
  params,
}: {
  params: Promise<{ page: string }>;
}) {
  const { page } = await params;
  if (page === "orders") redirect("/account/orders");
  if (Object.hasOwn(policies, page)) {
    const policy = policies[page as keyof typeof policies];
    const c = await publicBusiness();
    return (
      <>
        <Crumbs name={policy.title} />
        <section className="wrap narrow stack policy">
          <small>{c.name}</small>
          <h1>{policy.title}</h1>
          {policy.sections.map(([title, copy]) => (
            <div key={title}>
              <h2>{title}</h2>
              <p>{copy}</p>
            </div>
          ))}
          {page === "privacy" && (
            <p>
              Unpurchased drafts expire after {limits().draftDays} days without
              a save. Guest sessions may end earlier.
            </p>
          )}
          <p>
            Questions? <Link href="/contact">Contact support</Link> or email{" "}
            <a href={"mailto:" + c.SUPPORT_EMAIL}>{c.SUPPORT_EMAIL}</a>.
          </p>
        </section>
      </>
    );
  }
  if (Object.hasOwn(guides, page)) {
    const guide = guides[page as keyof typeof guides];
    const items = (await catalog()).filter((p) =>
      p.categories.includes(guide.category),
    );
    return (
      <>
        <Crumbs name={guide.category} shop />
        <section className="wrap guide">
          <div>
            <small>ConnectWithLove · Gift guide</small>
            <h1>{guide.title}</h1>
            <p>{guide.intro}</p>
            <a href="#collection" className="btn">
              Explore {guide.category.toLowerCase()} gifts
            </a>
          </div>
          <div>
            <h2>{guide.heading}</h2>
            <ol>
              {guide.tips.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ol>
          </div>
        </section>
        <section className="wrap" id="collection">
          <h2>Choose a surprise</h2>
          {items.length ? (
            <Grid items={cards(items)} />
          ) : (
            <Link href="/custom-request">Request a custom design</Link>
          )}
        </section>
      </>
    );
  }
  if (page === "templates" || page === "wishlist")
    return (
      <section className="wrap">
        <h1>{page === "wishlist" ? "Wishlist" : "Explore gifts"}</h1>
        <Market items={cards(await catalog())} wishlist={page === "wishlist"} />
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
