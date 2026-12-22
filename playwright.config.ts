import { defineConfig } from "@playwright/test";
export default defineConfig({
  workers: 2,
  use: { actionTimeout: 20000, baseURL: "http://localhost:3101" },
  webServer: {
    command: "node scripts/local.mjs test",
    url: "http://localhost:3101",
    timeout: 120000,
    reuseExistingServer: false,
  },
  timeout: 120000,
  expect: { timeout: 20000 },
});
