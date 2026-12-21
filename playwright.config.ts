import { defineConfig } from "@playwright/test";
export default defineConfig({
  use: { actionTimeout: 6000, baseURL: "http://localhost:3101" },
  webServer: {
    command: "npm run start -- -p 3101",
    url: "http://localhost:3101",
    reuseExistingServer: false,
  },
  timeout: 30000,
  expect: { timeout: 6000 },
});
