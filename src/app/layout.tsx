import "@fontsource-variable/playfair-display";
import "@fontsource-variable/playfair-display/wght-italic.css";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource/caveat/500.css";
import "./globals.css";
import Link from "next/link";
import { Heart, Menu, Package, Gift, Sparkles } from "lucide-react";
import { Sheet } from "@/components/ui/sheet";
import { site } from "@/config/site";
export const metadata = {
  title: site.name + " · Personalized Digital Gifts",
  description: site.tagline,
};
function Brand() {
  return (
    <Link href="/" className="brand">
      ConnectWith<em>Love</em>
    </Link>
  );
}
function links(group: Record<string, string>) {
  return Object.entries(group).map(([label, url]) => (
    <Link key={url} href={url}>
      {label}
    </Link>
  ));
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>
        <a className="sr-only focus:not-sr-only" href="#main">
          Skip to content
        </a>
        <div className="notice">
          <Sparkles size={14} />
          Personalized digital surprises starting at ₹49
          <Sparkles size={14} />
        </div>
        <header>
          <div className="wrap bar">
            <Brand />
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
              <Brand />
              <p>{site.tagline}</p>
              <a href={"mailto:" + site.email}>{site.email}</a>
            </div>
            {Object.entries({
              Explore: site.nav,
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
