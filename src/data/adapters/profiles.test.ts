import { describe, expect, it } from "vitest";
import { SAMPLE_RESPONSES, type Response } from "@/data/assessment";
import { addWarning, newWarnings } from "@/data/canonical";
import { fluencyAdapter, selfAssessmentAdapter, surveyRows } from "@/data/adapters/profiles";
import type { FluencySummary } from "@/data/fluency";

const base: Response = { ...SAMPLE_RESPONSES[0], id: "p1", handle: "Kite-Dev", team: " Heron ", submittedAt: "2026-12-05T10:00:00Z", answers: { u1: "daily", goals: ["automate", ""], win: "  ", f1: "explorer" } };
const file = (over: Partial<FluencySummary>): FluencySummary => ({ fileName: "f.json", importedAt: "2026-12-04T08:00:00Z", format: "cli-fluency", ...over });

describe("self-assessment answers as survey rows (ADR-0042)", () => {
  it("gives one row per answered question, keyed by the person and the team scope", () => {
    const { surveys, warnings } = selfAssessmentAdapter.read([base]);
    expect(surveys).toEqual([
      { respondent_key: "kite-dev", team_key: "team:heron", date: "2026-12-05", instrument: "self_assessment", item_id: "u1", value: "daily" },
      { respondent_key: "kite-dev", team_key: "team:heron", date: "2026-12-05", instrument: "self_assessment", item_id: "goals", value: ["automate"] },
      { respondent_key: "kite-dev", team_key: "team:heron", date: "2026-12-05", instrument: "self_assessment", item_id: "f1", value: "explorer" },
    ]);
    expect(Object.keys(warnings)).toEqual([]);
  });
  it("knows a person without a handle by their work email, and has no key without either", () => {
    const [byEmail] = selfAssessmentAdapter.read([{ ...base, handle: undefined, email: "kite@example.com" }]).surveys!;
    expect(byEmail.respondent_key).toBe("kite@example.com");
    const [anon] = selfAssessmentAdapter.read([{ ...base, handle: undefined }]).surveys!;
    expect(anon.respondent_key).toBeNull();
  });
  it("skips a profile with no real date and says so", () => {
    const res = selfAssessmentAdapter.read([{ ...base, submittedAt: "yesterday" }]);
    expect(res.surveys).toEqual([]);
    expect(res.warnings).toEqual({ "skipped: a profile without a date": 1 });
  });
});

describe("numbers stay numbers (PR #50 review)", () => {
  it("stars become numbers, and values outside the question's range are left out (round 2)", () => {
    const { surveys } = selfAssessmentAdapter.read([{ ...base, answers: { e1: "4", u2: "99", d1x: "5", x3: "0" } }]);
    expect(surveys!.map((s) => [s.item_id, s.value])).toEqual([["e1", 4]]);
  });
  it("scale and number answers become numbers; one that isn't a number is left out", () => {
    const { surveys } = selfAssessmentAdapter.read([{ ...base, answers: { u2: "4", x3: "2", d1x: "abc", u1: "daily" } }]);
    expect(surveys!.map((s) => [s.item_id, s.value])).toEqual([["u2", 4], ["x3", 2], ["u1", "daily"]]);
  });
});

describe("Fluency files as survey rows (ADR-0042, decision 158)", () => {
  const categories = [{ qid: "f1", name: "Prompting", stage: 2, evidence: [], tips: [] }, { qid: "f2", name: "Context", stage: 4, evidence: [], tips: [] }];
  it("gives one row per category stage and the overall stage, dated by the file", () => {
    const { surveys } = fluencyAdapter.read([{ ...base, fluency: [file({ generatedAt: "2026-12-03T09:00:00Z", overallStage: 3, categories })] }]);
    expect(surveys!.map((s) => [s.instrument, s.date, s.item_id, s.value])).toEqual([
      ["fluency_export", "2026-12-03", "f1", 2], ["fluency_export", "2026-12-03", "f2", 4], ["fluency_export", "2026-12-03", "overall", 3],
    ]);
  });
  it("combines machines (highest stage per category) and falls back to when the file was attached", () => {
    const work = file({ categories });
    const home = file({ importedAt: "2026-12-06T08:00:00Z", categories: [{ ...categories[0], stage: 3 }] });
    const { surveys } = fluencyAdapter.read([{ ...base, fluency: [work, home] }]);
    expect(surveys!.find((s) => s.item_id === "f1")).toMatchObject({ value: 3, date: "2026-12-06" });
  });
  it("leaves out stages outside 1 to 4 and notes an older file with no stages", () => {
    const res = fluencyAdapter.read([{ ...base, fluency: [file({ categories: [{ ...categories[0], stage: 9 }] })] }, { ...base, id: "p2", fluency: [file({ format: undefined, values: [{ key: "x", value: 1 }] })] }]);
    expect(res.surveys).toEqual([]);
    expect(res.warnings).toEqual({ "a Fluency file with no stages (older format)": 1 });
  });
  it("a profile without a Fluency file gives no rows", () => {
    expect(fluencyAdapter.read([base]).surveys).toEqual([]);
  });
});

describe("all survey rows from the loaded profiles", () => {
  it("answers first, then Fluency stages", () => {
    const { surveys } = surveyRows([{ ...base, fluency: [file({ overallStage: 2 })] }]);
    expect(surveys.map((s) => s.instrument)).toEqual(["self_assessment", "self_assessment", "self_assessment", "fluency_export"]);
  });
});

describe("warnings keyed by file text (PR #47 review)", () => {
  it("count __proto__ and constructor like any other reason", () => {
    const w = newWarnings();
    addWarning(w, "__proto__");
    addWarning(w, "constructor", 2);
    addWarning(w, "__proto__");
    expect(Object.entries(w)).toEqual([["__proto__", 2], ["constructor", 2]]);
  });
});
