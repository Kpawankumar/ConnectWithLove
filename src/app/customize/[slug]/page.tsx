import { notFound } from "next/navigation";
import { findProduct } from "@/data/products";
import Editor from "@/templates/Editor";
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params,
    p = findProduct(slug);
  if (!p) notFound();
  return <Editor key={slug} slug={p.slug} />;
}
