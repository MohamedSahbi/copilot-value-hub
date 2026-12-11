import { describe, expect, it } from "vitest";
import type { ToolActivityDay } from "@/data/canonical";
import { DEMO_ME_ACTIVITY, goalUntil, myDays, myKeys, myPhases, withoutPhaseNumber } from "@/data/my-phase";
import { forTeamPack } from "@/data/files";
import { parseResponse } from "@/data/schemas";

const row = (date: string, surfaces: ToolActivityDay["surfaces"], extra: Partial<ToolActivityDay> = {}): ToolActivityDay =>
  ({ person_key: "dev-a", tool: "github-copilot", date, surfaces, credits_used: null, vendor_phase: null, ...extra });

describe("your rows", () => {
  it("finds your rows by handle (with the Circle's handle ending) or work email", () => {
    const keys = myKeys([{ handle: "@Dev-A" }, { email: "Dev.A@Example.com" }, {}], "_acme");
    expect([...keys].sort()).toEqual(["dev-a", "dev.a@example.com"]);
    const rows = [row("2026-11-01", ["chat"], { person_key: "dev-a_acme" }), row("2026-11-02", ["chat"], { person_key: "dev.a@example.com" }), row("2026-11-03", ["chat"], { person_key: "someone" })];
    expect(myDays(rows, keys, "_acme").map((d) => d.date)).toEqual(["2026-11-01", "2026-11-02"]);
    expect(myDays(rows, new Set())).toEqual([]);
  });
});

describe("your phase (spec section 4)", () => {
  it("gives the phase for the latest 28 days, the phase before, credits and GitHub's newest name", () => {
    const r = myPhases(DEMO_ME_ACTIVITY)!;
    expect(r.windowEnd).toBe("2026-11-28");
    expect(r.tools).toHaveLength(1);
    expect(r.tools[0]).toMatchObject({ tool: "github-copilot", phase: 2, before: 1, vendorLabel: "Phase 1 · Code-first", mapping: "GitHub phases, May 2026", mismatch: false, activeDays: 14, credits: 66 });
    expect(r.reach).toEqual({ phase: 2, tool: "github-copilot" });
  });

  it("says nothing before when the files don't reach back, and null credits are not 0", () => {
    const r = myPhases([row("2026-11-27", ["cloud_agent"]), row("2026-11-28", ["cloud_agent"], { vendor_phase: "Phase 1" })])!;
    expect(r.tools[0]).toMatchObject({ phase: 3, before: null, credits: null, mismatch: true, vendorLabel: "Phase 1 · Code-first" });
  });

  it("gives no GitHub label to someone with no use, and none at all with no rows", () => {
    const r = myPhases([row("2026-11-28", [], { vendor_phase: "No Cohort" })])!;
    expect(r.tools[0]).toMatchObject({ phase: 0, vendorLabel: null, activeDays: 0 });
    expect(myPhases([])).toBeUndefined();
  });
});

describe("your phase goal (D-10)", () => {
  it("runs 28 days from the day it was set", () => {
    expect(goalUntil({ phase: 3, set: "2026-12-09" })).toBe("2027-01-06");
  });

  it("is read from your profile file, and never goes in a team pack", () => {
    const base = { id: "p1", submittedAt: "2026-11-28T09:00:00Z", name: "", role: "Developer", team: "Kite", answers: {} };
    const ok = parseResponse({ ...base, phaseGoal: { phase: 3, set: "2026-12-01" } });
    expect(ok.ok && ok.value.phaseGoal).toEqual({ phase: 3, set: "2026-12-01" });
    for (const bad of [{ phase: 0, set: "2026-12-01" }, { phase: 5, set: "2026-12-01" }, { phase: 2, set: "soon" }, "x"]) {
      const r = parseResponse({ ...base, phaseGoal: bad });
      expect(r.ok && r.value.phaseGoal).toBeUndefined();
    }
    if (ok.ok) expect(forTeamPack(ok.value)).not.toHaveProperty("phaseGoal");
  });
});

describe("one person under two IDs (ADR-0045, PR #54 review)", () => {
  it("counts the days of a handle and an email together", () => {
    const days = [
      row("2026-11-27", ["cloud_agent"], { person_key: "dev-a", credits_used: 2 }),
      row("2026-11-28", ["cloud_agent"], { person_key: "dev.a@example.com", credits_used: 3 }),
      row("2026-11-28", ["chat"], { person_key: "dev-a" }),
    ];
    const r = myPhases(days)!;
    expect(r.tools).toHaveLength(1);
    expect(r.tools[0]).toMatchObject({ phase: 3, activeDays: 2, credits: 5 });
  });
});

describe("withoutPhaseNumber (Q2, F20)", () => {
  it("drops GitHub's own phase number and keeps labels without one", () => {
    expect(withoutPhaseNumber("Phase 1 · Code-first")).toBe("Code-first");
    expect(withoutPhaseNumber("Chat-first users")).toBe("Chat-first users");
  });
});
