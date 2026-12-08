import { describe, expect, it } from "vitest";
import { isDay, latestDay, mergeActivity, type ToolActivityDay } from "@/data/canonical";

const d = (person_key: string, date: string, surfaces: ToolActivityDay["surfaces"]): ToolActivityDay => ({ person_key, tool: "github-copilot", date, surfaces, credits_used: null, vendor_phase: null });

describe("canonical rows (ADR-0042)", () => {
  it("a day in a newer file replaces the same day from an older one; other days stay", () => {
    const merged = mergeActivity([d("a", "2026-10-30", ["chat"]), d("a", "2026-11-01", ["chat"])], [d("a", "2026-11-01", ["cli"])]);
    expect(merged).toHaveLength(2);
    expect(merged.find((x) => x.date === "2026-11-01")?.surfaces).toEqual(["cli"]);
  });
  it("a day is a real calendar day", () => {
    expect(isDay("2026-11-28")).toBe(true);
    expect(isDay("2028-02-29")).toBe(true);
    for (const x of ["2026-13-01", "2026-02-30", "2026-11-28T00:00:00Z", "", 20261128]) expect(isDay(x)).toBe(false);
  });
  it("finds the latest day", () => {
    expect(latestDay([d("a", "2026-10-30", []), d("b", "2026-11-02", [])])).toBe("2026-11-02");
    expect(latestDay([])).toBeUndefined();
  });
});
