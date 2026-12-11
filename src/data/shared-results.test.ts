import { describe, expect, it } from "vitest";
import type { Response } from "@/data/assessment";
import type { SharedResult } from "@/data/self-check";
import { sharedResults } from "@/data/shared-results";

const person = (id: string, team: string, sharedResult?: SharedResult, submittedAt = "2026-12-01T10:00:00Z"): Response =>
  ({ id, handle: id, submittedAt, name: "", role: "Developer", department: "Eng", team, seniority: "", environment: "", answers: {}, ...(sharedResult ? { sharedResult } : {}) } as Response);
const r = (quadrant: SharedResult["quadrant"], stage: string | null = "Explorer"): SharedResult => ({ date: "2026-12-01", quadrant, stage });

describe("sharedResults (B3c)", () => {
  it("counts only people who shared, per result in a fixed order, and per stage", () => {
    const rows = [person("a", "Kite", r("agentic", "Collaborator")), person("b", "Kite", r("agentic")), person("c", "Kite", r("steps")), person("d", "Kite"), person("e", "Kite", r("lead", "Strategist")), person("x", "Owl", r("lead"))];
    const s = sharedResults(rows, { teams: ["Kite"] }, 3);
    expect(s.members).toBe(5);
    expect(s.shared).toBe(4);
    expect(s.results.map((x) => [x.id, x.n])).toEqual([["lead", 1], ["agentic", 2], ["foundations", 0], ["steps", 1]]);
    expect(s.stages).toEqual([{ name: "Strategist", n: 1 }, { name: "Collaborator", n: 1 }, { name: "Explorer", n: 2 }]);
  });

  it("shows nothing until enough people shared, never fewer than 3 even when the Circle shows every team", () => {
    const two = [person("a", "Kite", r("agentic")), person("b", "Kite", r("steps"))];
    const s = sharedResults(two, { teams: ["Kite"] }, 1);
    expect(s.needed).toBe(3);
    expect(s.results).toEqual([]);
    expect(s.stages).toEqual([]);
    expect(sharedResults(two, { teams: ["Kite"] }, 5).needed).toBe(5);
  });

  it("uses each person's latest profile: someone who stops sharing is not counted", () => {
    const rows = [person("a", "Kite", r("agentic"), "2026-11-01T10:00:00Z"), person("a", "Kite", undefined, "2026-12-01T10:00:00Z")];
    expect(sharedResults(rows, { teams: ["Kite"] }, 1).shared).toBe(0);
  });
});
