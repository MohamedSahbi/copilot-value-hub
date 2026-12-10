// Reads a usage-metrics NDJSON file in a web worker, or on the main thread where workers are missing.
// The GitHub Copilot adapter turns it into canonical days (ADR-0042); the per-person summary feeds today's tabs.
import { githubCopilotAdapter } from "@/data/adapters/github-copilot";
import { githubReposAdapter } from "@/data/adapters/github-repos";
import type { RepoActivityDay, ToolActivityDay, Warnings } from "@/data/canonical";
import { parseNdjson, summarizeMetrics, type NdjsonLine, type UserMetric } from "@/data/files";
import type { Skipped } from "@/data/schemas";

/** `repos`: days from the repository-level report, when the file is one (or holds its lines). */
export interface UsageRead { metrics: UserMetric[]; activity: ToolActivityDay[]; repos: RepoActivityDay[]; warnings: Warnings; rows: number; skipped: Skipped }

/** Everything read from the lines of one usage export. Used by the worker and the main-thread fallback. */
export function readUsageLines(lines: NdjsonLine[], skipped: Skipped, repoLines: readonly Record<string, unknown>[] = []): UsageRead {
  const { activity, warnings } = githubCopilotAdapter.read(lines.map((l) => l.obj));
  const repo = repoLines.length ? githubReposAdapter.read(repoLines) : undefined;
  if (repo) for (const [k, n] of Object.entries(repo.warnings)) warnings[k] = (Object.hasOwn(warnings, k) ? warnings[k] : 0) + n;
  return { metrics: summarizeMetrics(lines), activity, repos: repo?.repos ?? [], warnings, rows: lines.length, skipped };
}

export function readUsageFile(file: File): Promise<UsageRead> {
  if (typeof Worker === "undefined") {
    return file.text().then((t) => { const { lines, repos, skipped } = parseNdjson(t); return readUsageLines(lines, skipped, repos); });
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
