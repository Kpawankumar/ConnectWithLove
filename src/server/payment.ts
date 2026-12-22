import { z } from "zod";
const address = z.string().regex(/^[\w.-]{2,100}@[a-zA-Z0-9.-]{2,50}$/);
const payee = z.string().trim().min(1).max(80);
export const paymentFields = z.object({
  UPI_ID: z.union([z.literal(""), address]),
  UPI_PAYEE_NAME: z.union([z.literal(""), payee]),
  PAYMENT_ENABLED: z.boolean(),
  SUPPORT_EMAIL: z.email().max(254),
  BUSINESS_WHATSAPP: z.string().regex(/^(?:[1-9]\d{7,14})?$/),
});
type Payee = { UPI_ID: string; UPI_PAYEE_NAME: string };
export function enabled(
  mode: string,
  config: Payee & { PAYMENT_ENABLED: boolean },
  env: NodeJS.ProcessEnv,
) {
  return (
    mode === "production" &&
    config.PAYMENT_ENABLED &&
    env.PAYMENT_ENABLED === "true" &&
    address.safeParse(config.UPI_ID).success &&
    payee.safeParse(config.UPI_PAYEE_NAME).success &&
    config.UPI_ID === env.UPI_ID &&
    config.UPI_PAYEE_NAME === env.UPI_PAYEE_NAME
  );
}
export interface PaymentProvider {
  intent(config: Payee, reference: string, paise: number): string;
}
export const manualUPI: PaymentProvider = {
  intent(c, ref, paise) {
    const query = new URLSearchParams({
      pa: c.UPI_ID,
      pn: c.UPI_PAYEE_NAME,
      tr: ref,
      tn: ref,
      am: (paise / 100).toFixed(2),
      cu: "INR",
    });
    return "upi://pay?" + query.toString().replaceAll("+", "%20");
  },
};
