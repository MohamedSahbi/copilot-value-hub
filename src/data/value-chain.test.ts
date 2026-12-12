import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, SAMPLE_RESPONSES, type Response } from "@/data/assessment";
import type { UserMetric } from "@/data/files";
import { latestPerPerson, missingText, teamValues } from "@/data/value-chain";

const p = (id: string, team: string, handle: string | undefined, answers: Response["answers"], at = "2026-11-01"): Response =>
  ({ ...SAMPLE_RESPONSES[0], id, team, handle, answers, submittedAt: `${at}T09:00:00Z`, fluency: undefined });
const m = (login: string, over: Partial<UserMetric> = {}): UserMetric => ({ login, days: 5, activeDays: 3, interactions: 1, generations: 0, acceptances: 0, usedAgent: false, usedChat: false, lastDay: "", ...over });
// The floors from before ADR-0044 (1 for one team, 3 for several), which these cases were written for.
// "Costs per team" is off by default since B3a (ADR-0040): these tests are about the cost rows, so it is on.
const settings = { ...DEFAULT_SETTINGS, minTeam: 1 as const, minDepartment: 3 as const, costs: true };

describe("people", () => {
  it("keeps the latest profile per handle", () => {
    const list = latestPerPerson([p("1", "A", "Ana", {}, "2026-10-01"), p("2", "A", "ana", {}, "2026-11-01"), p("3", "A", undefined, {})]);
    expect(list.map((r) => r.id).sort()).toEqual(["2", "3"]);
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
    expect(a).toMatchObject({ team: "Alpha", n: 3, matched: 3, credits: 12 });
    expect(a.seats).toMatchObject({ paid: 5, active: 2, idle: 3, idleCost: 57 });
    expect(a.cost?.total).toBeCloseTo(5 * 19 + 12 * 0.04 + 6 * 50 + 12 * 50);
    expect(a.roi?.people).toBe(3);
  });
  it("uses no costs at all when costs per team are switched off in Settings", () => {
    const { rows } = teamValues(records, [], { currency: "EUR", teams: { Alpha: { paidSeats: 5, licencePrice: 19, hourlyCost: 50 } } }, { ...settings, costs: false });
    expect(rows[0].costs).toEqual({});
    expect(rows[0].cost).toBeNull();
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

describe("PR #22 review: floors from every loaded person (ADR-0032)", () => {
  it("a value from a group under the floor is held back with a note", () => {
    const records = [
      p("1", "Alpha", "a1", { d1: "2-4", f1: "explorer" }, "2026-11-01"), p("1b", "Alpha", "a1", { f1: "strategist" }, "2026-12-01"),
      p("2", "Alpha", "a2", { d1: "1-2" }), p("3", "Alpha", "a3", {}),
      p("4", "Beta", "b1", {}), p("5", "Beta", "b2", {}), p("6", "Beta", "b3", {}),
    ];
    const costs = { currency: "", teams: { Alpha: { paidSeats: 5, licencePrice: 19, creditPrice: 1, creditTotal: 10, trainingHours: 3, practiceHours: 3, hourlyCost: 50 } } };
    const { rows } = teamValues(records, [m("a1", { credits: 4, locAdded: 100 })], costs, settings);
    const a = rows.find((r) => r.team === "Alpha")!;
    expect(a.credits).toBeUndefined();
    expect(a.held.output).toMatch(/matched to the usage export/);
    expect(a.seats).toBeNull();
    expect(a.roi).toBeNull(); // 2 people answered time saved, under 3
    // The hidden credits (4) are not in the cost: the typed credit total (10) is used instead.
    expect(a.cost?.credits).toBe(10);
    expect(a.held.roi).toMatch(/answered how much time they save/);
  });
});

describe("step 5b: honest gaps in the value chain", () => {
  const three = (team: string, prefix: string, answers: Response["answers"] = {}) => [1, 2, 3].map((i) => p(`${prefix}${i}`, team, `${prefix}${i}`, answers));

  it("several teams with no one matched: no seats drawn, and the team is named", () => {
    const records = [...three("Kestrel", "k"), ...three("Otter", "o")];
    const costs = { currency: "", teams: { Kestrel: { paidSeats: 4 }, Otter: { paidSeats: 6 } } };
    const { rows } = teamValues(records, [m("k1"), m("k2"), m("k3")], costs, settings);
    const otter = rows.find((r) => r.team === "Otter")!;
    expect(otter.noneMatched).toBe(true);
    expect(otter.seats).toBeNull(); // not 6 idle seats
    const kestrel = rows.find((r) => r.team === "Kestrel")!;
    expect(kestrel.noneMatched).toBe(false);
    expect(kestrel.seats).toMatchObject({ paid: 4, active: 3 });
  });

  it("a credit price with an export that has no credits asks for the month's total", () => {
    const records = three("Kestrel", "k");
    const costs = { currency: "", teams: { Kestrel: { paidSeats: 4, licencePrice: 19, creditPrice: 0.04 } } };
    const { rows } = teamValues(records, [m("k1"), m("k2"), m("k3")], costs, settings);
    expect(rows[0].missing).toContain("credit price or total");
    expect(rows[0].creditWhy).toBe("no credits in export");
    expect(missingText(rows[0])).toMatch(/month's credit total \(this usage export has no AI credits/);
  });

  it("credits held back by the floor ask for the month's total, not a price", () => {
    const records = [...three("Kestrel", "k"), ...three("Otter", "o")];
    const costs = { currency: "", teams: { Kestrel: { paidSeats: 4, licencePrice: 19, creditPrice: 0.04 } } };
    const { rows } = teamValues(records, [m("k1", { credits: 5 })], costs, settings);
    expect(rows.find((r) => r.team === "Kestrel")!.creditWhy).toBe("held back");
    expect(missingText(rows.find((r) => r.team === "Kestrel")!)).toMatch(/held back/);
  });

  it("a typed credit total needs no reason", () => {
    expect(missingText({ missing: ["hourly cost"], creditWhy: undefined })).toBe("hourly cost");
  });
});
