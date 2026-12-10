import { describe, expect, it } from "vitest";
import type { ToolActivityDay } from "@/data/canonical";
import type { UserMetric } from "@/data/usage";
import { withoutUsageFile, type LoadedUsage } from "@/data/with-usage";

const day = (person: string, date: string, credits: number): ToolActivityDay => ({ person_key: person, tool: "github-copilot", date, surfaces: [], credits_used: credits, vendor_phase: null });
const metric = (login: string, file: string) => ({ login, file }) as unknown as UserMetric;

describe("withoutUsageFile", () => {
  const october: LoadedUsage = { name: "october.ndjson", metrics: [metric("rowan-kite", "october.ndjson")], activity: [day("rowan-kite", "2026-10-01", 1), day("rowan-kite", "2026-10-02", 1)] };
  const overlap: LoadedUsage = { name: "late-october.ndjson", metrics: [metric("rowan-kite", "late-october.ndjson")], activity: [day("rowan-kite", "2026-10-02", 5), day("rowan-kite", "2026-10-03", 5)] };

  it("takes off only that file's days and people", () => {
    const other = day("otter-sample", "2026-10-01", 2);
    const cur = { metrics: [metric("otter-sample", "team.ndjson"), ...october.metrics], activity: [other, ...october.activity] };
    const next = withoutUsageFile(cur, october, []);
    expect(next.activity).toEqual([other]);
    expect(next.metrics.map((m) => m.login)).toEqual(["otter-sample"]);
  });

  it("brings back another loaded file's copy of a day or a person", () => {
    // October loaded first, then the overlapping file, which won the shared day and the person's summary.
    const cur = { metrics: [...overlap.metrics], activity: [october.activity[0], ...overlap.activity] };
    const next = withoutUsageFile(cur, overlap, [october]);
    expect(next.activity.map((d) => `${d.date}:${d.credits_used}`).sort()).toEqual(["2026-10-01:1", "2026-10-02:1"]);
    expect(next.metrics.map((m) => m.file)).toEqual(["october.ndjson"]);
  });
});
