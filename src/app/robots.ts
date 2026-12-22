import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { indexable } from "@/server/seo";
import { settings } from "@/server/env";
export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection();
  if (!indexable()) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/gift/",
        "/admin",
        "/api/",
        "/auth",
        "/checkout/",
        "/payment/",
        "/account",
        "/order/",
        "/orders",
        "/order-confirmation/",
        "/track-order",
        "/customize/",
        "/wishlist",
      ],
    },
    sitemap: settings().CWL_ORIGIN + "/sitemap.xml",
  };
}
