import { meta } from "@/server/seo";
import { notFound } from "next/navigation";
import { published } from "@/server/catalog";
import Engine from "@/templates/Engine";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const p = await published((await params).slug);
  return p
    ? meta(
        "/demo/" + p.slug,
        p.name + " live demo",
        "Try this interactive example with fictional names and photos. " +
          p.description,
        p.thumbnail,
      )
    : {};
}
function nextMidnightDate() {
  return new Date(Date.now() + 86400000).toLocaleDateString("sv-SE", {
    timeZone: "Asia/Kolkata",
  });
}
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params,
    p = await published(slug);
  if (!p) notFound();
  const data =
    p.slug === "midnight-birthday"
      ? {
          ...p.demo,
          specialDate: nextMidnightDate(),
        }
      : p.demo;
  return <Engine key={slug} data={data} mode="demo" />;
}
