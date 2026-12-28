import { defineConfig, devices } from "@playwright/test";
import snapshot from "./contracts/openapi.json";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  // Every project uses explicit test fixtures, never a live Backend profile.
  metadata: { apiMode: "contract-mock", openApiVersion: snapshot.info.version },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://127.0.0.1:3100",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "contract-mock-chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "contract-mock-mobile-chromium", use: { ...devices["Pixel 7"] } },
  ],
  webServer: [
    {
      command: "node scripts/test-catalog-api.mjs",
      url: "http://127.0.0.1:3201/health",
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: "pnpm start --port 3100",
      url: "http://127.0.0.1:3100",
      env: { API_INTERNAL_URL: "http://127.0.0.1:3201" },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
