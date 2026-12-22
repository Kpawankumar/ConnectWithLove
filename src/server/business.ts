import { unstable_cache } from "next/cache";
import "server-only";
import { z } from "zod";
import { limits } from "./limits";
import { settings } from "./env";
import { database, requireThat } from "./core";
import { paymentFields, enabled } from "./payment";
import { site } from "@/config/site";
const text = z.string().trim().min(1).max(120);
const social = z.union([
  z.literal(""),
  z.url({ protocol: /^https$/ }).max(300),
]);
export const businessSchema = z
  .object({
    name: text,
    ...paymentFields.shape,
    instagram: social,
    facebook: social,
    instructions: z.string().trim().min(1).max(500),
    announcement: text,
    defaultDays: z.number().int().min(1).max(730),
    maintenance: z.boolean(),
  })
  .refine((c) => !c.PAYMENT_ENABLED || !!(c.UPI_ID && c.UPI_PAYEE_NAME));
export async function business() {
  const { rows } = await database().query(
    "select value from site_settings where key='business'",
  );
  return businessSchema.parse(
    rows[0]?.value ?? {
      name: site.name,
      SUPPORT_EMAIL: process.env.SUPPORT_EMAIL || site.email,
      BUSINESS_WHATSAPP: process.env.BUSINESS_WHATSAPP || "",
      UPI_ID: process.env.UPI_ID || "",
      UPI_PAYEE_NAME: process.env.UPI_PAYEE_NAME || "",
      PAYMENT_ENABLED: false,
      instagram: "",
      facebook: "",
      instructions:
        "We check payments manually. Return to your order for the gift link after verification.",
      announcement: "Personalized digital surprises · Free live previews",
      defaultDays: Math.min(30, limits().validity),
      maintenance: false,
    },
  );
}
type Business = z.infer<typeof businessSchema>;
export function collection(c: Business) {
  return enabled(settings().CWL_MODE, c, process.env);
}
export function publicInfo(c: Business) {
  return {
    support: c.SUPPORT_EMAIL,
    whatsapp: c.BUSINESS_WHATSAPP,
    instructions: c.instructions,
    name: c.name,
    local: settings().CWL_MODE === "local",
  };
}
export async function storeOpen() {
  const c = await business();
  requireThat(
    !c.maintenance,
    "Checkout is paused for maintenance. Please try again later.",
    503,
  );
  return c;
}
export const publicBusiness = unstable_cache(
  async () => {
    const {
      name,
      announcement,
      maintenance,
      instagram,
      facebook,
      BUSINESS_WHATSAPP,
      SUPPORT_EMAIL,
    } = await business();
    return {
      name,
      announcement,
      maintenance,
      instagram,
      facebook,
      BUSINESS_WHATSAPP,
      SUPPORT_EMAIL,
    };
  },
  ["store-presentation"],
  { tags: ["catalog"], revalidate: 120 },
);
