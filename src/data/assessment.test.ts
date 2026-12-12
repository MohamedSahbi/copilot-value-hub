import { describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS, QUESTIONS, SAMPLE_RESPONSES, fromRow, normalizeSettings, toRow,
} from "@/data/assessment";
import { must } from "@/test-utils";

describe("settings", () => {
  it("fills defaults for unknown input, and drops the old section switches (ADR-0059)", () => {
    expect(normalizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings({ enabled: { fluency: false }, leaderCheck: false, mindsetQuestions: false })).toEqual(DEFAULT_SETTINGS);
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
