import { describe, expect, it } from "vitest";
import type { Response } from "@/data/assessment";
import type { FluencySummary } from "@/data/fluency";
import { ownFluency } from "@/features/hub-context";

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
