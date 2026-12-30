import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  testMatch: "*.spec.mjs",
  outputDir: "../../.checks/test-results",
  forbidOnly: true,
  fullyParallel: true,
  workers: process.env.CI ? 4 : 2,
  retries: 0,
  timeout: 30_000,
  reporter: "list",
  globalSetup: "./global-setup.mjs",
  use: {
    browserName: "chromium",
    viewport: { width: 1280, height: 800 },
    // global-setup.mjs sets this before the test workers load the config.
    baseURL: process.env.SITE_URL,
  },
});
