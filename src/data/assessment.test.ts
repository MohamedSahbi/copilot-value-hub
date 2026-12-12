import { describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS, PILLARS, QUESTIONS, SAMPLE_RESPONSES, averageScores, enabledPillars, fromRow, levelOf,
  normalizeSettings, wellbeingNote, overall, questionScore, questionsFor, scoreResponse, toRow,
} from "@/data/assessment";
import { must } from "@/test-utils";

const q = (kind: string) => must(QUESTIONS.find((x) => x.kind === kind && !x.reverse), `a ${kind} question`);

describe("questionScore", () => {
  it("maps a 1 to 5 scale onto 0 to 100", () => {
    const scale = q("scale");
    expect(questionScore(scale, "1")).toBe(0);
    expect(questionScore(scale, "3")).toBe(50);
    expect(questionScore(scale, "5")).toBe(100);
  });
  it("reverses reverse-scored questions", () => {
    const rev = QUESTIONS.find((x) => x.reverse && (x.kind === "scale" || x.kind === "stars"));
    expect(rev).toBeDefined();
    expect(questionScore(must(rev, "a reverse-scored question"), "5")).toBe(0);
  });
  it("returns null for missing or out-of-range answers", () => {
    const scale = q("scale");
    expect(questionScore(scale, undefined)).toBeNull();
    expect(questionScore(scale, "")).toBeNull();
    expect(questionScore(scale, "9")).toBeNull();
  });
  it("caps multi-choice scores at 100", () => {
    const multi = must(QUESTIONS.find((x) => x.kind === "multi" && x.maxPoints), "a scored multi-choice question");
    const all = must(multi.options, "options of the multi-choice question").map((o) => o.value);
    expect(questionScore(multi, all)).toBe(100);
    expect(questionScore(multi, [])).toBe(0);
  });
});

describe("scores", () => {
  it("gives every sample person scores between 0 and 100", () => {
    for (const r of SAMPLE_RESPONSES) {
      for (const v of Object.values(scoreResponse(r))) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(100);
      }
    }
  });
  it("leaves switched-off pillars out", () => {
    const s = scoreResponse(SAMPLE_RESPONSES[0], ["usage"]);
    expect(Object.keys(s)).toEqual(["usage"]);
  });
  it("averages and rounds, and returns null when there is nothing", () => {
    expect(overall({ usage: 50, models: 61 })).toBe(56);
    expect(overall({})).toBeNull();
    expect(averageScores([{ usage: 10 }, { usage: 21, models: 40 }])).toEqual({ usage: 16, models: 40 });
  });
  it("maps scores to levels at 40, 60 and 80", () => {
    expect([39, 40, 59, 60, 79, 80].map(levelOf)).toEqual(["Needs support", "Developing", "Developing", "Good", "Good", "Great"]);
  });
});

describe("questionsFor", () => {
  it("hides leader-only questions from developers", () => {
    expect(questionsFor("Developer").some((x) => x.leadersOnly)).toBe(false);
    expect(questionsFor("Engineering manager").some((x) => x.leadersOnly)).toBe(true);
  });
});

describe("settings", () => {
  it("fills defaults for unknown input, and turns every section on again (B5c)", () => {
    expect(normalizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    const off = Object.fromEntries(PILLARS.map((p) => [p.id, false]));
    expect(enabledPillars(normalizeSettings({ enabled: { ...off, fluency: false, metrics: false } }))).toEqual(PILLARS.map((p) => p.id));
    expect(normalizeSettings({ enabled: { fluency: false, metrics: false } }).enabled).toEqual(DEFAULT_SETTINGS.enabled);
  });

  it("defaults to team level and keeps only a known view", () => {
    expect(DEFAULT_SETTINGS.visibility).toBe("team");
    expect(normalizeSettings({ visibility: "person" }).visibility).toBe("person");
    expect(normalizeSettings({ visibility: "everyone" }).visibility).toBe("team");
  });

  it("reads the Circle name, and the older board name from earlier team packs", () => {
    expect(normalizeSettings({ circleName: "  Platform  " }).circleName).toBe("Platform");
    expect(normalizeSettings({ boardName: "Payments" }).circleName).toBe("Payments");
    expect(normalizeSettings({ circleName: "Platform", boardName: "Payments" }).circleName).toBe("Platform");
    expect(normalizeSettings({ circleName: 42 }).circleName).toBe("");
  });
});

describe("CSV rows", () => {
  it("round-trips a person through toRow and fromRow", () => {
    const r = SAMPLE_RESPONSES[0];
    const back = must(fromRow(toRow(r), "x"), "the row read back");
    expect(back).toMatchObject({ id: r.id, handle: r.handle, role: r.role, team: r.team, department: r.department });
    // Empty answers are dropped on purpose; everything else comes back unchanged.
    for (const [k, v] of Object.entries(r.answers)) {
      if (!QUESTIONS.some((x) => x.id === k)) continue;
      expect(back.answers[k]).toEqual(v === "" ? undefined : v);
    }
  });
});

describe("question bank 2 (ADR-0016, decisions 59 and 61)", () => {
  it("'About how many?' shows and is kept only under 'More than 8 hours', and only between 8 and 40", async () => {
    const { QUESTIONS, cleanAnswers, shownFor } = await import("@/data/assessment");
    const d1x = QUESTIONS.find((q) => q.id === "d1x")!;
    expect(shownFor(d1x, { d1: "8+" })).toBe(true);
    expect(shownFor(d1x, { d1: "4-8" })).toBe(false);
    expect(cleanAnswers({ d1: "8+", d1x: "20" })).toEqual({ d1: "8+", d1x: "20" });
    expect(cleanAnswers({ d1: "4-8", d1x: "20" })).toEqual({ d1: "4-8" });
    expect(cleanAnswers({ d1: "8+", d1x: "41" })).toEqual({ d1: "8+" });
    expect(cleanAnswers({ d1: "8+", d1x: "" })).toEqual({ d1: "8+" });
  });
  it("the lens statements are unscored, so Experience scores stay comparable with version 1", async () => {
    const { QUESTIONS, SAMPLE_RESPONSES, scoreResponse } = await import("@/data/assessment");
    for (const id of ["x1", "x2", "x3", "d1x"]) expect(QUESTIONS.find((q) => q.id === id)?.pillar).toBeUndefined();
    const r = SAMPLE_RESPONSES[0];
    const without = { ...r, answers: Object.fromEntries(Object.entries(r.answers).filter(([k]) => !k.startsWith("x"))) };
    expect(scoreResponse(r)).toEqual(scoreResponse(without));
  });
  it("profiles record the bank version; files without one read as before", async () => {
    const { parseResponse } = await import("@/data/schemas");
    const { SAMPLE_RESPONSES } = await import("@/data/assessment");
    const r = parseResponse({ ...SAMPLE_RESPONSES[0], bank: 2 });
    expect(r.ok && r.value.bank).toBe(2);
    const old = parseResponse({ ...SAMPLE_RESPONSES[0], bank: undefined });
    expect(old.ok && old.value.bank).toBeUndefined();
    const bad = parseResponse({ ...SAMPLE_RESPONSES[0], bank: "x" });
    expect(bad.ok && bad.value.bank).toBeUndefined();
  });
});

describe("CSV keeps the question bank version (PR #22 review)", () => {
  it("round-trips bank through toRow and fromRow", async () => {
    const { QUESTION_BANK_VERSION, SAMPLE_RESPONSES, fromRow, toRow } = await import("@/data/assessment");
    expect(fromRow(toRow(SAMPLE_RESPONSES[0]), "x").bank).toBe(QUESTION_BANK_VERSION);
    expect(fromRow({ ...toRow(SAMPLE_RESPONSES[0]), bank: "" }, "x").bank).toBeUndefined();
    expect(fromRow({ ...toRow(SAMPLE_RESPONSES[0]), bank: "two" }, "x").bank).toBeUndefined();
  });
});

describe("wellbeingNote (A6)", () => {
  it("frustration first, then no time to practise", () => {
    expect(wellbeingNote({ x3: "4" })).toBe("frustration");
    expect(wellbeingNote({ x3: "5", n1: "1" })).toBe("frustration");
    expect(wellbeingNote({ n1: "2" })).toBe("time");
    expect(wellbeingNote({ x3: "3", n1: "1" })).toBe("time");
  });
  it("stays away otherwise, and when the answers are missing", () => {
    expect(wellbeingNote({ x3: "3", n1: "3" })).toBeUndefined();
    expect(wellbeingNote({})).toBeUndefined();
    expect(wellbeingNote({ n1: "" })).toBeUndefined();
  });
  it("does not read a section the Circle switched off (ADR-0015)", () => {
    expect(wellbeingNote({ x3: "5" }, { experience: false })).toBeUndefined();
    expect(wellbeingNote({ x3: "5", n1: "1" }, { experience: false })).toBe("time");
    expect(wellbeingNote({ n1: "1" }, { enablement: false })).toBeUndefined();
  });
});
