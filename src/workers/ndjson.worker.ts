// Parses a usage-metrics NDJSON file off the main thread, as a stream (ADR-0027).
import { parseNdjsonStream, summarizeMetrics } from "@/data/files";

self.onmessage = async (e: MessageEvent<File>) => {
  try {
    const { lines, skipped } = await parseNdjsonStream(e.data.stream());
    self.postMessage({ ok: true, metrics: summarizeMetrics(lines), rows: lines.length, skipped });
  } catch {
    self.postMessage({ ok: false });
  }
};
