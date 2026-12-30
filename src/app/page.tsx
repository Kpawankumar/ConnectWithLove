import { meta, Schema } from "@/server/seo";
import { settings } from "@/server/env";
import { cards, catalog } from "@/server/catalog";
import { Grid } from "@/components/Market";
import { connection } from "next/server";

export async function generateMetadata() {
  await connection();
  return meta(
    "/",
    "Personalized digital gifts in India",
    "Choose a New Year surprise, a love letter, a birthday cake or your love story. Add photos and share a private gift link.",
  );
}
export default async function Home() {
  const items = cards(await catalog());
  return (
    <>
      <Schema
        value={{
          "@type": "WebSite",
          name: "ConnectWithLove",
          url: settings().CWL_ORIGIN,
        }}
      />
      <section className="wrap collection">
        <div className="center">
          <h1>
            Send a little <em>love.</em>
          </h1>
          <p>
            Preview a gift, add your photos and words, then share a private
            link.
          </p>
        </div>
        <Grid items={items} />
      </section>
    </>
  );
}
