import path from "node:path";
import { defineConfig } from "vitest/config";

// Unit tests for the data layer. Browser tests live in e2e/ and run with Playwright.
export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  define: { __APP_VERSION__: JSON.stringify("0.0.0-test") },
  test: {
    include: ["src/**/*.test.ts", "scripts/**/*.test.ts"],
    environment: "node",
    // `npm run test:coverage`: how much of the data layer the unit tests run. Components are covered by e2e/ instead.
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["src/**/*.test.ts", "src/**/*.d.ts"],
      reporter: ["text-summary", "html", "json-summary"],
      // A floor a little under today's numbers (11 Dec 2026: 92% statements, 86% branches), so coverage can't slide unseen.
      thresholds: { statements: 90, branches: 83, functions: 86, lines: 92 },
    },
  },
});
