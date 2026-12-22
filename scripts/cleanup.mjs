import { existsSync } from "node:fs";
import { settings } from "../src/server/env.ts";
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const env = settings();
if (env.CWL_MODE !== "production")
  throw Error("Use a configured HTTPS deployment.");
const args = process.argv.slice(2);
if (args.length && (args.length !== 1 || args[0] !== "--apply"))
  throw Error("Usage: npm run cleanup [-- --apply]");
const apply = args.length === 1;
const url = new URL("/api/cleanup", env.CWL_ORIGIN);
if (apply) url.searchParams.set("apply", "true");
console.log(apply ? "Applying cleanup" : "Dry run", url.origin);
const response = await fetch(url, {
  method: "POST",
  redirect: "error",
  headers: { Authorization: "Bearer " + env.CWL_CLEANUP_KEY },
});
if (
  !response.ok ||
  !response.headers.get("content-type")?.includes("application/json")
)
  throw Error("Check deployment access, configuration and cleanup status.");
console.log(await response.json());
