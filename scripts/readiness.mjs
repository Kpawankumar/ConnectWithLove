import { readFileSync, existsSync } from "node:fs";
import { Client } from "pg";
import { createClient } from "@supabase/supabase-js";
import { settings } from "../src/server/env.ts";
import { limits } from "../src/server/limits.ts";
import { enabled, paymentFields } from "../src/server/payment.ts";
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const env = process.env;
function check(ok, label) {
  console.log(ok ? "PASS" : "BLOCKED", label);
  if (!ok) process.exitCode = 1;
}
check(env.CWL_MODE === "production", "Production mode");
check(
  !env.CWL_TEST &&
    !env.CWL_LOCAL_DB &&
    !env.CWL_PRIVATE_ROOT &&
    !/^(1|true)$/i.test(env.DEMO_PAYMENT || ""),
  "No local or demo flags",
);
for (const field of [
  "CWL_ORIGIN",
  "SUPABASE_URL",
  "SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SECRET_KEY",
  "DATABASE_URL",
  "CWL_SIGNING_KEY",
  "CWL_CLEANUP_KEY",
])
  check(!!env[field], field);
check(
  paymentFields.shape.SUPPORT_EMAIL.safeParse(env.SUPPORT_EMAIL).success,
  "Support email",
);
check(
  enabled(
    env.CWL_MODE,
    {
      UPI_ID: env.UPI_ID,
      UPI_PAYEE_NAME: env.UPI_PAYEE_NAME,
      PAYMENT_ENABLED: true,
    },
    env,
  ),
  "Manual UPI launch configuration (leave off for preview)",
);
check(
  !Object.keys(env).some((k) =>
    /^NEXT_PUBLIC_.*(SECRET|SERVICE_ROLE|DATABASE_URL|SIGNING_KEY|CLEANUP_KEY)/.test(
      k,
    ),
  ),
  "No secret variable names exposed publicly",
);
let config;
try {
  limits();
  const c = settings();
  if (c.CWL_MODE === "production") config = c;
} catch {}
check(config, "Valid HTTPS origin, keys, database URL and limits");
if (!config) {
  check(
    false,
    "Migrations, storage, business settings and founder admin could not be checked",
  );
} else {
  const db = new Client({
    connectionString: config.DATABASE_URL,
    ssl: {
      rejectUnauthorized: true,
      ca: config.DATABASE_CA?.replaceAll("\\n", "\n"),
    },
    connectionTimeoutMillis: 8000,
    query_timeout: 10000,
  });
  try {
    await db.connect();
    await db.query("begin read only");
    const sql = readFileSync(
      new URL("./verify-database.sql", import.meta.url),
      "utf8",
    );
    const checks = (await db.query(sql)).rows[0];
    for (const [name, ok] of Object.entries(checks)) check(ok, name);
    const stored = (
      await db.query(
        "select value from public.site_settings where key='business'",
      )
    ).rows[0]?.value;
    check(
      stored && !stored.maintenance,
      "Saved business settings and open storefront",
    );
    check(
      paymentFields.safeParse(stored).success &&
        stored.SUPPORT_EMAIL === env.SUPPORT_EMAIL &&
        enabled(config.CWL_MODE, stored, env),
      "Matching admin support and payment settings",
    );
    await db.query("rollback");
  } catch {
    check(
      false,
      "Database connection, migration objects, admin and runtime grants. Review pending SQL files.",
    );
  } finally {
    await db.end().catch(() => {});
  }
  try {
    const client = createClient(
      config.SUPABASE_URL,
      config.SUPABASE_SECRET_KEY,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    const { data, error } = await client.storage.listBuckets();
    check(
      !error &&
        ["gift-images", "gift-audio", "gift-attachments"].every((id) =>
          data?.some((b) => b.id === id && b.public === false),
        ),
      "Three private Storage buckets",
    );
  } catch {
    check(false, "Unable to verify private Storage");
  }
}
console.log(
  "Review docs/LAUNCH_CHECKLIST.md separately for identity, delivery, ownership and policy checks.",
);
