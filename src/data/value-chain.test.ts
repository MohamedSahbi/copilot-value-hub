import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, SAMPLE_RESPONSES, type Response } from "@/data/assessment";
import type { UserMetric } from "@/data/files";
import { latestPerPerson, lensCounts, teamValues, voicesFor } from "@/data/value-chain";

const p = (id: string, team: string, handle: string | undefined, answers: Response["answers"], at = "2026-11-01"): Response =>
  ({ ...SAMPLE_RESPONSES[0], id, team, handle, answers, submittedAt: `${at}T09:00:00Z`, fluency: undefined });
const m = (login: string, over: Partial<UserMetric> = {}): UserMetric => ({ login, days: 5, activeDays: 3, interactions: 1, generations: 0, acceptances: 0, usedAgent: false, usedChat: false, lastDay: "", ...over });
const settings = { ...DEFAULT_SETTINGS };

describe("people and lens counts", () => {
  it("keeps the latest profile per handle", () => {
    const list = latestPerPerson([p("1", "A", "Ana", {}, "2026-10-01"), p("2", "A", "ana", {}, "2026-11-01"), p("3", "A", undefined, {})]);
    expect(list.map((r) => r.id).sort()).toEqual(["2", "3"]);
  });
  it("counts disagree, neutral and agree per lens statement, never averages", () => {
    const c = lensCounts([p("1", "A", "a", { x1: "5", x3: "1" }), p("2", "A", "b", { x1: "3", x3: "4" }), p("3", "A", "c", { x1: "9" })]);
    expect(c.find((x) => x.questionId === "x1")).toMatchObject({ lens: "confidence", disagree: 0, neutral: 1, agree: 1 });
    expect(c.find((x) => x.questionId === "x3")).toMatchObject({ lens: "frustration", disagree: 1, agree: 1 });
    expect(c.map((x) => x.questionId)).toEqual(expect.arrayContaining(["e2", "d3", "x1", "x2", "x3"]));
  });
});

describe("team values (ADR-0032 floors)", () => {
  const records = [
    p("1", "Alpha", "a1", { d1: "2-4" }), p("2", "Alpha", "a2", { d1: "0" }), p("3", "Alpha", "a3", { d1: "1-2" }),
    p("4", "Solo", "s1", { d1: "4-8" }),
  ];
  const metrics = [m("a1", { credits: 10, locAdded: 500 }), m("a2", { activeDays: 0, credits: 2 }), m("a3"), m("zz", { credits: 99 })];
  const costs = { currency: "EUR", teams: { Alpha: { paidSeats: 5, licencePrice: 19, creditPrice: 0.04, trainingHours: 6, practiceHours: 12, hourlyCost: 50 } } };

  it("hides teams under the department floor and computes the chain for the rest", () => {
    const { rows, floor, hidden } = teamValues(records, metrics, costs, settings);
    expect(floor).toBe(3);
    expect(hidden).toBe(1);
    const a = rows[0];
    expect(a).toMatchObject({ team: "Alpha", n: 3, matched: 3, credits: 12, linesAdded: 500, creditsPer100: 2, trainingPerPerson: 2 });
    expect(a.seats).toMatchObject({ paid: 5, active: 2, idle: 3, idleCost: 57 });
    expect(a.cost?.total).toBeCloseTo(5 * 19 + 12 * 0.04 + 6 * 50 + 12 * 50);
    expect(a.roi?.people).toBe(3);
  });
  it("names the missing inputs and shows no ROI without them", () => {
    const { rows } = teamValues(records, [], { currency: "", teams: { Alpha: { paidSeats: 5 } } }, settings);
    expect(rows[0].cost).toBeNull();
    expect(rows[0].roi).toBeNull();
    expect(rows[0].missing).toContain("hourly cost");
    expect(rows[0].seats).toBeNull(); // no usage export
  });
  it("one team: every login in the export counts toward active seats", () => {
    const one = records.filter((r) => r.team === "Alpha");
    const { rows } = teamValues(one, metrics, costs, settings);
    expect(rows[0].seats).toMatchObject({ active: 3, idle: 2 }); // a1, a3 and zz
  });
});

describe("voices", () => {
  it("follow the floor and leave a lone role out at team level", () => {
    const list = [p("1", "Alpha", "a", { win: "Saved a day" }), p("2", "Alpha", "b", {}), p("3", "Alpha", "c", {}), p("4", "Solo", "s", { win: "Hidden" })];
    const v = voicesFor(list, { ...settings, visibility: "team" }, "Win");
    expect(v).toEqual([{ kind: "Win", text: "Saved a day", who: "Developer, Alpha" }]);
  });
});

describe("PR #22 review: floors from every loaded person (ADR-0032)", () => {
  it("voices keep the department floor and role rule when only one team is still shown", () => {
    const alpha = [
      p("a1", "Alpha", "a1", { win: "Tests in minutes" }), p("a2", "Alpha", "a2", {}), p("a3", "Alpha", "a3", {}),
      { ...p("a4", "Alpha", "a4", {}), role: "Tech lead" as const }, { ...p("a5", "Alpha", "a5", { win: "Lead win" }), role: "Tech lead" as const },
    ];
    const list = [...alpha, p("b1", "Beta", "b1", { win: "Hidden team" })];
    const v = voicesFor(list, { ...settings, visibility: "team" }, "Win", new Set(["Alpha"]));
    expect(v.map((x) => x.text)).toEqual(["Tests in minutes", "Lead win"]);
    // Floor 3 comes from both teams: 2 tech leads in Alpha is under it, so the role is left out.
    expect(v.find((x) => x.text === "Lead win")?.who).toBe("Alpha");
  });
  it("a value from a group under the floor is held back with a note", () => {
    const records = [
      p("1", "Alpha", "a1", { d1: "2-4", f1: "explorer" }, "2026-11-01"), p("1b", "Alpha", "a1", { f1: "strategist" }, "2026-12-01"),
      p("2", "Alpha", "a2", { d1: "1-2" }), p("3", "Alpha", "a3", {}),
      p("4", "Beta", "b1", {}), p("5", "Beta", "b2", {}), p("6", "Beta", "b3", {}),
    ];
    const costs = { currency: "", teams: { Alpha: { paidSeats: 5, licencePrice: 19, creditPrice: 1, creditTotal: 10, trainingHours: 3, practiceHours: 3, hourlyCost: 50 } } };
    const { rows } = teamValues(records, [m("a1", { credits: 4, locAdded: 100 })], costs, settings);
    const a = rows.find((r) => r.team === "Alpha")!;
    expect(a.stageChange).toBeNull();
    expect(a.held.stage).toMatch(/Fewer than 3 people in Alpha have two assessments/);
    expect(a.credits).toBeUndefined();
    expect(a.held.output).toMatch(/matched to the usage export/);
    expect(a.seats).toBeNull();
    expect(a.roi).toBeNull(); // 2 people answered time saved, under 3
    // The hidden credits (4) are not in the cost: the typed credit total (10) is used instead.
    expect(a.cost?.credits).toBe(10);
    expect(a.held.roi).toMatch(/answered how much time they save/);
  });
});
