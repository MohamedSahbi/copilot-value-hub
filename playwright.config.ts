import { defineConfig, devices } from "@playwright/test";

// PW_CHROMIUM_PATH lets a machine with a pre-installed Chromium skip `playwright install`.
// Browser smoke and accessibility checks against the production build (ADR-0026).
const chromium = { launchOptions: { executablePath: process.env.PW_CHROMIUM_PATH || undefined } };
// The journeys and smoke tests also run in Firefox, WebKit (Safari's engine) and at phone size: they walk every board,
// so they catch what breaks in another browser without running all tests three more times.
const journeys = /(journey|smoke)\.spec\.ts$/;

export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env.CI,
  // In CI a failed test runs once more, with a trace. Passing on the retry still fails the run (flaky), so it gets fixed.
  retries: process.env.CI ? 1 : 0,
  failOnFlakyTests: !!process.env.CI,
  reporter: process.env.CI ? [["github"], ["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: "http://localhost:4173", trace: process.env.CI ? "on-first-retry" : "off" },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"], ...chromium } },
    { name: "firefox", testMatch: journeys, use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", testMatch: journeys, use: { ...devices["Desktop Safari"] } },
    { name: "phone", testMatch: journeys, use: { ...devices["Pixel 7"], ...chromium } },
  ],
  webServer: [
    { command: "npm run build && npm run preview -- --port 4173 --strictPort", url: "http://localhost:4173", reuseExistingServer: !process.env.CI, timeout: 120_000 },
    // The public build, with GoatCounter on and a made-up site code: e2e/stats.spec.ts catches every request (ADR-0024).
    { command: "vite build --outDir dist-stats && vite preview --outDir dist-stats --port 4174 --strictPort", env: { VITE_GOATCOUNTER_CODE: "e2e-stats" }, url: "http://localhost:4174", reuseExistingServer: !process.env.CI, timeout: 120_000 },
  ],
});
