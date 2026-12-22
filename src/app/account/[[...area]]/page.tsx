import { catalog, cards } from "@/server/catalog";
import { notFound } from "next/navigation";
import Dashboard from "@/components/Dashboard";
export default async function Account({
  params,
}: {
  params: Promise<{ area?: string[] }>;
}) {
  const tab = (await params).area?.join("/") || "";
  if (!["", "orders", "drafts", "gifts", "profile", "favorites"].includes(tab))
    notFound();
  return (
    <Dashboard
      tab={tab}
      items={tab === "favorites" ? cards(await catalog()) : []}
    />
  );
}
