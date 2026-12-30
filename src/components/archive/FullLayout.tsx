import { guidePaths, guides } from "@/config/landing";
import { publicBusiness } from "@/server/business";
import { connection } from "next/server";
import localFont from "next/font/local";
import "../../app/globals.css";
import Link from "next/link";
import { Heart, Menu, Package, Gift, Sparkles } from "lucide-react";
import { Sheet } from "@/components/ui/sheet";
import { site } from "@/config/site";
const display = localFont({
  variable: "--display",
  src: [
    {
      path: "../../../node_modules/@fontsource-variable/playfair-display/files/playfair-display-latin-wght-normal.woff2",
      weight: "400 900",
    },
    {
      path: "../../../node_modules/@fontsource-variable/playfair-display/files/playfair-display-latin-wght-italic.woff2",
      weight: "400 900",
      style: "italic",
    },
  ],
  adjustFontFallback: "Times New Roman",
});
const body = localFont({
  variable: "--jakarta",
  src: "../../../node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2",
  weight: "200 800",
});
const script = localFont({
  variable: "--script",
  src: "../../../node_modules/@fontsource/caveat/files/caveat-latin-500-normal.woff2",
  weight: "500",
  preload: false,
});
export const metadata = {
  title: site.name + " · Personalized Digital Gifts",
  description: site.tagline,
  robots: { index: false, follow: false },
};
function Brand({ name }: { name: string }) {
  return (
    <Link href="/" className="brand">
      {name === site.name ? (
        <>
          ConnectWith<em>Love</em>
        </>
      ) : (
        name
      )}
    </Link>
  );
}
function links(group: Record<string, string>) {
  return Object.entries(group).map(([label, url]) => (
    <Link key={url} prefetch={false} href={url}>
      {label}
    </Link>
  ));
}
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  const c = await publicBusiness();
  return (
    <html
      lang="en-IN"
      className={[display.variable, body.variable, script.variable].join(" ")}
    >
      <body>
        <a className="sr-only focus:not-sr-only" href="#main">
          Skip to content
        </a>
        <div className="notice">
          <Sparkles size={14} />
          {c.maintenance
            ? "Store maintenance · checkout paused"
            : c.announcement}
          <Sparkles size={14} />
        </div>
        <header>
          <div className="wrap bar">
            <Brand name={c.name} />
            <nav>{links(site.nav)}</nav>
            <div className="actions">
              <Link aria-label="Wishlist" href="/wishlist">
                <Heart size={21} />
              </Link>
              <Link href="/account" className="order">
                <Package size={18} />
                My account
              </Link>
              <Link className="btn small" href="/templates">
                <Gift size={17} />
                Explore Gifts
              </Link>
              <Sheet title="Menu" trigger={<Menu />} className="hamburger">
                <div className="stack">
                  {links(site.nav)}
                  {links(site.support)}
                </div>
              </Sheet>
            </div>
          </div>
        </header>
        <main id="main">{children}</main>
        <footer>
          <div className="wrap foot">
            <div>
              <Brand name={c.name} />
              <p>{site.tagline}</p>
              <a href={"mailto:" + c.SUPPORT_EMAIL}>{c.SUPPORT_EMAIL}</a>
              {c.BUSINESS_WHATSAPP && (
                <a href={"https://wa.me/" + c.BUSINESS_WHATSAPP}>
                  WhatsApp support
                </a>
              )}
              {c.instagram && <a href={c.instagram}>Instagram</a>}
              {c.facebook && <a href={c.facebook}>Facebook</a>}
            </div>
            {Object.entries({
              Explore: {
                ...site.nav,
                ...Object.fromEntries(
                  guidePaths.map((k) => [
                    guides[k].category + " gifts",
                    "/" + k,
                  ]),
                ),
              },
              Support: site.support,
              Policies: site.policies,
            }).map(([k, v]) => (
              <div className="stack" key={k}>
                <strong>{k}</strong>
                {links(v)}
              </div>
            ))}
          </div>
        </footer>
      </body>
    </html>
  );
}

