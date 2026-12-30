import { notFound } from "next/navigation";
import { published } from "@/server/catalog";
import Editor from "@/templates/Editor";
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params,
    p = await published(slug, { fresh: true });
  if (!p) notFound();
  return <Editor key={slug} product={p} />;
}
