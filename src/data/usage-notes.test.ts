import { describe, expect, it } from "vitest";
import type { ToolActivityDay } from "@/data/canonical";
import { phaseNotes } from "@/data/usage-notes";

const day = (person_key: string, date: string, vendor_phase: string): ToolActivityDay => ({ person_key, tool: "github-copilot", date, surfaces: ["chat"], credits_used: null, vendor_phase });

describe("notes on a usage export", () => {
  it("counts where GitHub's phase differs, names the mapping, and lists fields not read", () => {
    const activity = [day("a", "2026-11-27", "Phase 2"), day("a", "2026-11-28", "Phase 2"), day("b", "2026-11-28", "No Cohort"), day("b", "2026-11-27", "No Cohort")];
    expect(phaseNotes(activity, { "field not read: used_teleport": 1, "more fields not read": 2 })).toEqual([
      "GitHub's own phase differs from this hub's for 1 person (GitHub phases, May 2026); this hub's phase is kept",
      "fields this hub doesn't read yet: used_teleport and 2 more",
    ]);
  });
  it("says nothing when all agree, and never names a person", () => {
    expect(phaseNotes([day("a", "2026-11-28", "No Cohort")], {})).toEqual([]);
  });
});
