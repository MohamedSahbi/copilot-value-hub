import { describe, expect, it } from "vitest";
import type { Response } from "@/data/assessment";
import type { FluencySummary } from "@/data/fluency";
import { ownFluency, withInvite } from "@/features/hub-context";
import { DEFAULT_SETTINGS } from "@/data/assessment";
import { readInvite } from "@/data/circle";

const file = (name: string, stage: number): FluencySummary => ({ fileName: name, importedAt: "2026-12-09T10:00:00Z", overallStage: stage, categories: [{ qid: "f1", name: "Prompt engineering", stage, evidence: [], tips: [] }] });
const profile = (id: string, fluency?: FluencySummary[]): Response => ({
  id, submittedAt: "2026-12-01T10:00:00Z", name: "", role: "Developer", department: "Unassigned", team: "Kite", seniority: "", environment: "", answers: {}, ...(fluency ? { fluency } : {}),
} as Response);

describe("ownFluency", () => {
  it("keeps your profiles' files and those loaded on /me, the same export once", () => {
    const work = file("work.json", 2);
    const home = file("home.json", 3);
    const got = ownFluency([profile("me", [work]), profile("other", [file("x.json", 4)])], new Set(["me"]), [{ ...work, fileName: "again.json" }, home]);
    expect(got.map((f) => f.fileName)).toEqual(["again.json", "home.json"]);
  });

  it("never takes someone else's files", () => {
    expect(ownFluency([profile("other", [file("x.json", 4)])], new Set(["me"]), [])).toEqual([]);
  });
});

describe("withInvite and the cost switch (PR #65 review)", () => {
  const saved = { ...DEFAULT_SETTINGS, circleName: "Platform", costs: true };
  it("keeps cost on when an older link without cost= names the Circle already saved", () => {
    expect(withInvite(saved, readInvite("?circle=platform&view=team")!).costs).toBe(true);
  });
  it("turns cost off for another Circle's older link", () => {
    expect(withInvite(saved, readInvite("?circle=Search&view=team")!).costs).toBe(false);
  });
  it("follows a newer link that says cost=0 or cost=1", () => {
    expect(withInvite(saved, readInvite("?circle=Platform&view=team&cost=0")!).costs).toBe(false);
    expect(withInvite({ ...saved, costs: false }, readInvite("?circle=Platform&view=team&cost=1")!).costs).toBe(true);
  });
});
