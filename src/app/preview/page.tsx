import Image from "next/image";
import { Play } from "lucide-react";
import { catalog } from "@/server/catalog";
import { storefront } from "@/data/products";

export const metadata = {
  title: "Gift previews",
  robots: { index: false, follow: false },
};

export default async function Previews() {
  const items = await catalog();
  return (
    <section className="wrap collection previews">
      <div className="center">
        <span className="brand">
          ConnectWith<em>Love</em>
        </span>
        <h1>
          Choose a <em>gift</em>
        </h1>
        <p>Tap a cover to try the full experience.</p>
      </div>
      <div className="preview-grid">
        {storefront.map((slug) => {
          const p = items.find((item) => item.slug === slug);
          if (!p) return null;
          const classic =
            slug === "new-year"
              ? items.find((item) => item.slug === "new-year-classic")
              : null;
          return (
            <article key={slug}>
              <a href={p.preview + "?view=gallery"}>
                <div className="art">
                  <Image
                    unoptimized
                    alt=""
                    src={p.thumbnail}
                    width={600}
                    height={520}
                  />
                  <span>
                    <Play size={17} fill="currentColor" aria-hidden />
                  </span>
                </div>
                <h2>{classic ? "New Year 2027" : p.name}</h2>
                {classic && <small>Premium</small>}
              </a>
              {classic && (
                <a
                  className="classic-preview"
                  href={classic.preview + "?view=gallery"}
                >
                  Try Classic
                </a>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
