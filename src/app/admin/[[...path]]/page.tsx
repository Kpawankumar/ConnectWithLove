import { settings } from "@/server/env";
import { current } from "@/server/core";
import { notFound, redirect } from "next/navigation";
import Admin from "@/components/Admin";
import "./admin.css";
export default async function Page({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  const user = await current();
  if (!user || user.guest) redirect("/auth");
  if (!user.admin) notFound();
  const { path = [] } = await params;
  const [area = "overview", id] = path;
  if (
    path.length > 2 ||
    (id && !["orders", "templates"].includes(area)) ||
    ![
      "overview",
      "orders",
      "payments",
      "templates",
      "customers",
      "gifts",
      "media",
      "reviews",
      "coupons",
      "requests",
      "messages",
      "analytics",
      "settings",
      "audit-logs",
    ].includes(area)
  )
    notFound();
  return (
    <Admin
      local={settings().CWL_MODE === "local"}
      key={area + id}
      area={area}
      id={id}
    />
  );
}
