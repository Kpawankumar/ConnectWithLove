import { settings } from "../src/server/env.ts";
try {
  process.loadEnvFile(".env.local");
} catch (e) {
  if (e.code !== "ENOENT") throw e;
}
try {
  console.log("Validated", settings().CWL_MODE, "settings");
} catch {
  console.error(
    "Missing or invalid environment. Check .env.example and docs/SUPABASE_SETUP.md.",
  );
  process.exitCode = 1;
}
