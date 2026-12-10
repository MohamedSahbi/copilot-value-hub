import { describe, expect, it } from "vitest";
import type { ToolActivityDay } from "@/data/canonical";
import type { UserMetric } from "@/data/usage";
import { liveUsage, withoutUsageFile, type LoadedUsage } from "@/data/with-usage";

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

describe("liveUsage", () => {
  const october: LoadedUsage = { name: "october.ndjson", metrics: [metric("rowan-kite", "october.ndjson")], activity: [day("rowan-kite", "2026-10-01", 1)] };
  const november: LoadedUsage = { name: "november.ndjson", metrics: [metric("rowan-kite", "november.ndjson")], activity: [day("rowan-kite", "2026-11-01", 2)] };

  it("keeps an earlier file of the same person listed while its days are loaded", () => {
    // November replaced Rowan's summary, but October's days are still on the page.
    expect(liveUsage([october, november], [...october.activity, ...november.activity]).map((f) => f.name)).toEqual(["october.ndjson", "november.ndjson"]);
  });

  it("drops files whose days are gone, also when another file has the same day", () => {
    expect(liveUsage([october, november], [])).toEqual([]);
    // Cleared in Files and data, then a new copy of the same day loaded: October's own row is gone.
    expect(liveUsage([october], [day("rowan-kite", "2026-10-01", 1)])).toEqual([]);
  });

  it("with the same person in two files, removing the later one keeps the earlier one's days", () => {
    const cur = { metrics: [...november.metrics], activity: [...october.activity, ...november.activity] };
    const next = withoutUsageFile(cur, november, liveUsage([october], cur.activity));
    expect(next.activity).toEqual(october.activity);
    expect(next.metrics.map((m) => m.file)).toEqual(["october.ndjson"]);
  });
});
