import { describe, expect, it } from "vitest";
import { fluencyOf, mergeFluency, mergeSignals, sameExport, type FluencySummary } from "@/data/fluency";

const file = (over: Partial<FluencySummary>): FluencySummary => ({ fileName: "f.json", importedAt: "2026-12-01T00:00:00Z", format: "cli-fluency", categories: [], ...over });
const cat = (qid: string, stage: number) => ({ qid, name: qid, stage, evidence: [`${qid}-${stage}`], tips: [] });

describe("several Fluency exports, one per machine (ADR-0005)", () => {
  it("returns nothing for no files and the file itself for one", () => {
    expect(mergeFluency(undefined)).toBeUndefined();
    const one = file({});
    expect(mergeFluency([one])).toBe(one);
    expect(fluencyOf({ fluency: [one] })).toBe(one);
  });
  it("takes the highest stage per category, with that file's evidence", () => {
    const m = mergeFluency([file({ categories: [cat("f1", 2), cat("f2", 3)], overallStage: 2 }), file({ categories: [cat("f1", 4)], overallStage: 3, overallLabel: "Collaborator" })]);
    expect(m?.categories?.map((c) => [c.qid, c.stage, c.evidence[0]])).toEqual([["f1", 4, "f1-4"], ["f2", 3, "f2-3"]]);
    expect(m?.overallStage).toBe(3);
    expect(m?.overallLabel).toBe("Collaborator");
    expect(m?.fileName).toBe("2 files");
  });
  it("adds counts, weights rates by sessions, joins lists and takes the highest distinct count", () => {
    const s = mergeSignals([
      { sessions: 30, toolCalls: 10, switchPct: 10, models: ["a"], distinctTools: 4, surfaces: { chat: 1 }, costMix: { low: 1, medium: 0, high: 0, unknown: 0 } },
      { sessions: 10, toolCalls: 5, switchPct: 50, models: ["a", "b"], distinctTools: 6, surfaces: { chat: 2, agent: 1 }, costMix: { low: 0, medium: 2, high: 0, unknown: 0 } },
    ]);
    expect(s).toMatchObject({ sessions: 40, toolCalls: 15, switchPct: 20, models: ["a", "b"], distinctTools: 6, surfaces: { chat: 3, agent: 1 }, costMix: { low: 1, medium: 2, high: 0, unknown: 0 } });
  });
  it("averages rates plainly when no file has sessions", () => {
    expect(mergeSignals([{ autoPct: 10 }, { autoPct: 30 }]).autoPct).toBe(20);
  });
  it("uses the latest export date", () => {
    expect(mergeFluency([file({ generatedAt: "2026-11-01" }), file({ generatedAt: "2026-11-20" })])?.generatedAt).toBe("2026-11-20");
  });
  it("spots the same export loaded twice, whatever its file name", () => {
    const a = file({ generatedAt: "2026-11-01", categories: [cat("f1", 2)], signals: { sessions: 4 } });
    expect(sameExport(a, { ...a, fileName: "copy.json" })).toBe(true);
    expect(sameExport(a, { ...a, signals: { sessions: 5 } })).toBe(false);
    // Attached again later, under another machine label: still the same file.
    expect(sameExport(a, { ...a, importedAt: "2026-12-07T10:00:00Z", machine: "Home" })).toBe(true);
  });
  it("two machines with no date or sessions and the same stages are not the same export (PR #19 review)", () => {
    const work = file({ categories: [{ ...cat("f1", 2), evidence: ["Used plan mode in 4 sessions"] }], signals: { toolCalls: 12 } });
    const home = file({ categories: [{ ...cat("f1", 2), evidence: ["Used plan mode in 1 session"] }], signals: { toolCalls: 3 } });
    expect(sameExport(work, home)).toBe(false);
    expect(sameExport(work, { ...work, signals: { toolCalls: 12 } })).toBe(true);
  });
});
