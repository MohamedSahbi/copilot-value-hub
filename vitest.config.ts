import path from "node:path";
import { defineConfig } from "vitest/config";

// Unit tests for the data layer. Browser tests live in e2e/ and run with Playwright.
export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  define: { __APP_VERSION__: JSON.stringify("0.0.0-test") },
  test: { include: ["src/**/*.test.ts", "scripts/**/*.test.ts"], environment: "node" },
});
