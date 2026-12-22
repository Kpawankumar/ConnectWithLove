import { limits } from "../src/server/limits.ts";
import { paymentFields, enabled } from "../src/server/payment.ts";
import { settings } from "../src/server/env.ts";
try {
  process.loadEnvFile(".env.local");
} catch (e) {
  if (e.code !== "ENOENT") throw e;
}
try {
  limits();
  const mode = settings().CWL_MODE;
  const env = process.env;
  if (mode === "production") {
    const config = paymentFields.parse({
      UPI_ID: env.UPI_ID || "",
      UPI_PAYEE_NAME: env.UPI_PAYEE_NAME || "",
      SUPPORT_EMAIL: env.SUPPORT_EMAIL || "pawankumar731179@gmail.com",
      BUSINESS_WHATSAPP: env.BUSINESS_WHATSAPP || "",
      PAYMENT_ENABLED: env.PAYMENT_ENABLED === "true",
    });
    if (config.PAYMENT_ENABLED && !enabled(mode, config, env))
      throw Error("Invalid UPI settings");
  }
  console.log("Validated", mode, "settings");
} catch {
  console.error(
    "Missing or invalid environment. Check .env.example and docs/SUPABASE_SETUP.md.",
  );
  process.exitCode = 1;
}
