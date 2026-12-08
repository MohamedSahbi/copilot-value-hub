import { describe, expect, it } from "vitest";
import { latestDay, mergeActivity, type ToolActivityDay } from "@/data/canonical";

const d = (person_key: string, date: string, surfaces: ToolActivityDay["surfaces"]): ToolActivityDay => ({ person_key, tool: "github-copilot", date, surfaces, credits_used: null, vendor_phase: null });

describe("canonical rows (ADR-0042)", () => {
  it("a day in a newer file replaces the same day from an older one; other days stay", () => {
    const merged = mergeActivity([d("a", "2026-10-30", ["chat"]), d("a", "2026-11-01", ["chat"])], [d("a", "2026-11-01", ["cli"])]);
    expect(merged).toHaveLength(2);
    expect(merged.find((x) => x.date === "2026-11-01")?.surfaces).toEqual(["cli"]);
  });
  it("finds the latest day", () => {
    expect(latestDay([d("a", "2026-10-30", []), d("b", "2026-11-02", [])])).toBe("2026-11-02");
    expect(latestDay([])).toBeUndefined();
  });
});
