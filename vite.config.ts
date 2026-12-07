import { readFileSync } from "node:fs";
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";
import { cleanStatsCode } from "./src/lib/stats-code";

/**
 * GoatCounter on the public site only (ADR-0024, ADR-0028): when VITE_GOATCOUNTER_CODE is set, the CSP allows a
 * request to that one site's /count address. Without it (self-hosted builds), the CSP allows no outside host at all.
 */
function statsCsp(code: string | undefined): Plugin {
  return {
    name: "cvh-stats-csp",
    transformIndexHtml(html) {
      if (!code) return html;
      return html.replace("connect-src 'self'", `connect-src 'self' https://${code}.goatcounter.com`);
    },
  };
}

// Relative base so the build runs from any folder on any static host (ADR-0007).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const raw = process.env.VITE_GOATCOUNTER_CODE ?? env.VITE_GOATCOUNTER_CODE;
  const code = cleanStatsCode(raw);
  if (raw?.trim() && !code) throw new Error(`VITE_GOATCOUNTER_CODE "${raw}" is not a GoatCounter site code (lowercase letters, digits, dashes).`);
  // The running version in the footer: package.json, which release-please raises in each release PR (ADR-0030).
  const version = (JSON.parse(readFileSync(path.resolve(__dirname, "package.json"), "utf8")) as { version: string }).version;
  return {
    base: "./",
    define: { __APP_VERSION__: JSON.stringify(version) },
    plugins: [react(), tailwindcss(), statsCsp(code)],
    resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
    build: {
      sourcemap: false,
      rollupOptions: {
        output: {
          // React and the router change rarely: their own file stays cached between releases.
          manualChunks: (id) => (/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler)\//.test(id) ? "react" : undefined),
        },
      },
    },
  };
});
