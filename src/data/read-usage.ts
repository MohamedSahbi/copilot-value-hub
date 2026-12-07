// Reads a usage-metrics NDJSON file in a web worker, or on the main thread where workers are missing.
import { parseNdjson, summarizeMetrics, type UserMetric } from "@/data/files";
import type { Skipped } from "@/data/schemas";

export interface UsageRead { metrics: UserMetric[]; rows: number; skipped: Skipped }

export function readUsageFile(file: File): Promise<UsageRead> {
  if (typeof Worker === "undefined") {
    return file.text().then((t) => { const { lines, skipped } = parseNdjson(t); return { metrics: summarizeMetrics(lines), rows: lines.length, skipped }; });
  }
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("../workers/ndjson.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<{ ok: boolean } & UsageRead>) => {
      worker.terminate();
      if (e.data.ok) resolve({ metrics: e.data.metrics, rows: e.data.rows, skipped: e.data.skipped });
      else reject(new Error("unreadable"));
    };
    worker.onerror = () => { worker.terminate(); reject(new Error("unreadable")); };
    worker.postMessage(file);
  });
}
