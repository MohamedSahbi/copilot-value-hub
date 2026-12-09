// Reads a usage-metrics NDJSON file in a web worker, or on the main thread where workers are missing.
// The GitHub Copilot adapter turns it into canonical days (ADR-0042); the per-person summary feeds today's tabs.
import { githubCopilotAdapter } from "@/data/adapters/github-copilot";
import type { ToolActivityDay, Warnings } from "@/data/canonical";
import { parseNdjson, summarizeMetrics, type NdjsonLine, type UserMetric } from "@/data/files";
import type { Skipped } from "@/data/schemas";

export interface UsageRead { metrics: UserMetric[]; activity: ToolActivityDay[]; warnings: Warnings; rows: number; skipped: Skipped }

/** Everything read from the lines of one usage export. Used by the worker and the main-thread fallback. */
export function readUsageLines(lines: NdjsonLine[], skipped: Skipped): UsageRead {
  const { activity, warnings } = githubCopilotAdapter.read(lines.map((l) => l.obj));
  return { metrics: summarizeMetrics(lines), activity, warnings, rows: lines.length, skipped };
}

export function readUsageFile(file: File): Promise<UsageRead> {
  if (typeof Worker === "undefined") {
    return file.text().then((t) => { const { lines, skipped } = parseNdjson(t); return readUsageLines(lines, skipped); });
  }
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("../workers/ndjson.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<{ ok: boolean } & UsageRead>) => {
      worker.terminate();
      if (e.data.ok) { const { ok: _ok, ...read } = e.data; void _ok; resolve(read); }
      else reject(new Error("unreadable"));
    };
    worker.onerror = () => { worker.terminate(); reject(new Error("unreadable")); };
    worker.postMessage(file);
  });
}
