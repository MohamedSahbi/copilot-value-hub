import { defineConfig, devices } from "@playwright/test";

// PW_CHROMIUM_PATH lets a machine with a pre-installed Chromium skip `playwright install`.
// Browser smoke and accessibility checks against the production build (ADR-0026).
export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: { baseURL: "http://localhost:4173", trace: "off" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], launchOptions: { executablePath: process.env.PW_CHROMIUM_PATH || undefined } } }],
  webServer: [
    { command: "npm run build && npm run preview -- --port 4173 --strictPort", url: "http://localhost:4173", reuseExistingServer: !process.env.CI, timeout: 120_000 },
    // The public build, with GoatCounter on and a made-up site code: e2e/stats.spec.ts catches every request (ADR-0024).
    { command: "vite build --outDir dist-stats && vite preview --outDir dist-stats --port 4174 --strictPort", env: { VITE_GOATCOUNTER_CODE: "e2e-stats" }, url: "http://localhost:4174", reuseExistingServer: !process.env.CI, timeout: 120_000 },
  ],
});
