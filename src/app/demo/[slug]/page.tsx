import { notFound } from "next/navigation";
import { published } from "@/server/catalog";
import Engine from "@/templates/Engine";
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
