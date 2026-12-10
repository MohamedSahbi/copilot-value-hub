// Parses a usage-metrics NDJSON file off the main thread, as a stream (ADR-0027), through the adapter (ADR-0042).
import { parseNdjsonStream } from "@/data/files";
import { readUsageLines } from "@/data/read-usage";

self.onmessage = async (e: MessageEvent<File>) => {
  try {
    const { lines, repos, skipped } = await parseNdjsonStream(e.data.stream());
    self.postMessage({ ok: true, ...readUsageLines(lines, skipped, repos) });
  } catch {
    self.postMessage({ ok: false });
  }
};
