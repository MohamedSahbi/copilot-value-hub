// The GoatCounter site code check, shared by the app and the build (vite.config.ts). No browser code here.
const CODE_RE = /^[a-z0-9][a-z0-9-]{0,49}$/;

/** The GoatCounter site code, or undefined when statistics are off (empty or not a valid code). */
export function cleanStatsCode(raw: unknown): string | undefined {
  const code = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  return CODE_RE.test(code) ? code : undefined;
}
