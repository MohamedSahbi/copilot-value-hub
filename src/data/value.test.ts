import { describe, expect, it } from "vitest";
import { SAMPLE_RESPONSES, type Response } from "@/data/assessment";
import type { UserMetric } from "@/data/files";
import { WEEKS_PER_MONTH, creditsPer100Lines, hoursSaved, monthlyCost, roiRange, seats, stageChanges, stageOf } from "@/data/value";

const ans = (answers: Response["answers"]) => ({ answers });
const metric = (over: Partial<UserMetric>): UserMetric => ({ login: "x", days: 1, activeDays: 1, interactions: 0, generations: 0, acceptances: 0, usedAgent: false, usedChat: false, lastDay: "", ...over });

describe("hours saved (decision 59)", () => {
  it("maps each band to low, expected, high", () => {
    expect(hoursSaved(ans({ d1: "0" }))).toEqual([0, 0, 0]);
    expect(hoursSaved(ans({ d1: "1-2" }))).toEqual([1, 1.5, 2]);
    expect(hoursSaved(ans({ d1: "8+" }))).toEqual([8, 10, 12]);
    expect(hoursSaved(ans({}))).toBeNull();
    expect(hoursSaved(ans({ d1: "weird" }))).toBeNull();
  });
  it("uses 'About how many?' above 8 hours, with 25% either side, only between 8 and 40", () => {
    expect(hoursSaved(ans({ d1: "8+", d1x: "20" }))).toEqual([15, 20, 25]);
    expect(hoursSaved(ans({ d1: "8+", d1x: "80" }))).toEqual([8, 10, 12]);
    expect(hoursSaved(ans({ d1: "4-8", d1x: "20" }))).toEqual([4, 6, 8]);
  });
});

describe("monthly cost (decisions 57, 58)", () => {
  const full = { paidSeats: 10, licencePrice: 19, creditPrice: 0.04, trainingHours: 8, practiceHours: 20, hourlyCost: 50 };
  it("adds licences, credits, training and practice", () => {
    expect(monthlyCost(full, 1000)).toEqual({ cost: { licence: 190, credits: 40, training: 400, practice: 1000, total: 1630 } });
  });
  it("uses the typed credit total without the usage export", () => {
    const r = monthlyCost({ ...full, creditPrice: undefined, creditTotal: 75 });
    expect("cost" in r && r.cost.credits).toBe(75);
  });
  it("names every missing input and returns no cost", () => {
    expect(monthlyCost({ paidSeats: 10 })).toEqual({ missing: ["licence price", "credit price or total", "training hours", "practice time", "hourly cost"] });
    expect(monthlyCost({ ...full, hourlyCost: -1 }, 10)).toEqual({ missing: ["hourly cost"] });
  });
});

describe("seats", () => {
  it("counts active and idle seats and the idle cost", () => {
    expect(seats(5, [metric({ activeDays: 3 }), metric({ activeDays: 0 }), undefined], 19)).toEqual({ paid: 5, active: 1, idle: 4, idleCost: 76, moreActiveThanPaid: false });
    expect(seats(1, [metric({}), metric({})])).toMatchObject({ idle: 0, idleCost: undefined, moreActiveThanPaid: true });
  });
});

describe("ROI as a range (ADR-0004, decision 60)", () => {
  it("is (value - cost) / cost for low, expected and high, with break-even hours", () => {
    const people = [ans({ d1: "2-4" }), ans({ d1: "0" }), ans({})];
    const r = roiRange(people, 1000, 50)!;
    expect(r.people).toBe(2);
    expect(r.value.map((v) => Math.round(v))).toEqual([Math.round(2 * WEEKS_PER_MONTH * 50), Math.round(3 * WEEKS_PER_MONTH * 50), Math.round(4 * WEEKS_PER_MONTH * 50)]);
    expect(r.roi[1]).toBeCloseTo((3 * WEEKS_PER_MONTH * 50 - 1000) / 1000);
    expect(r.breakEven).toBeCloseTo(1000 / (2 * WEEKS_PER_MONTH * 50));
    expect(r.aboveBreakEven).toBe(1); // 3 h is above about 2.3 h; 0 h is not
  });
  it("gives nothing without people, cost or hourly cost", () => {
    expect(roiRange([ans({})], 1000, 50)).toBeNull();
    expect(roiRange([ans({ d1: "1-2" })], 0, 50)).toBeNull();
    expect(roiRange([ans({ d1: "1-2" })], 100, 0)).toBeNull();
  });
});

describe("Fluency stage and its change", () => {
  const base = SAMPLE_RESPONSES[0];
  const self = (id: string, at: string, stage: string): Response => ({ ...base, id, handle: "Ana", submittedAt: at, fluency: undefined, answers: { f1: stage, f2: stage, f3: stage, f4: stage, f5: stage, f6: stage } });
  it("prefers the Fluency file, else the mean of self-rated stages", () => {
    expect(stageOf({ ...base, fluency: [{ fileName: "f", importedAt: "", overallStage: 3 }] })).toEqual({ stage: 3, source: "fluency" });
    expect(stageOf({ ...base, fluency: undefined, answers: { f1: "skeptic", f2: "strategist" } })).toEqual({ stage: 2.5, source: "self" });
    expect(stageOf({ ...base, fluency: undefined, answers: {} })).toBeNull();
  });
  it("is latest minus previous under the same handle, like with like", () => {
    const list = [self("b", "2026-12-01", "collaborator"), self("a", "2026-10-15", "explorer"), { ...self("c", "2026-11-01", "explorer"), handle: "solo" }];
    expect(stageChanges(list)).toEqual([{ handle: "ana", team: base.team, change: 1 }]);
    const mixed = [self("a", "2026-10-15", "explorer"), { ...self("b", "2026-12-01", "explorer"), fluency: [{ fileName: "f", importedAt: "", overallStage: 4 }] }];
    expect(stageChanges(mixed)).toEqual([]);
  });
});

describe("credits per 100 lines", () => {
  it("uses only people with both numbers, and needs lines", () => {
    expect(creditsPer100Lines([metric({ credits: 3, locAdded: 200 }), metric({ credits: 5 }), undefined])).toBe(1.5);
    expect(creditsPer100Lines([metric({ credits: 3, locAdded: 0 })])).toBeNull();
    expect(creditsPer100Lines([metric({})])).toBeNull();
  });
});

describe("typed costs in the team pack (decisions 57, 58; ADR-0022)", () => {
  it("round-trips through a team pack and drops bad values", async () => {
    const { DEFAULT_SETTINGS } = await import("@/data/assessment");
    const { parseHubJson, teamPack } = await import("@/data/files");
    const costs = { currency: "EUR", teams: { Platform: { paidSeats: 8, licencePrice: 19, hourlyCost: 60 } } };
    const pack = JSON.parse(JSON.stringify(teamPack([], [], { ...DEFAULT_SETTINGS, costs: true }, [], costs)));
    expect(parseHubJson(pack, "t").costs).toEqual(costs);
    pack.costs.teams.Platform.paidSeats = -3;
    pack.costs.teams.Platform.note = "<b>x</b>";
    pack.costs.teams["__proto__"] = { paidSeats: 1 };
    pack.costs.currency = "EURO-DOLLAR";
    const read = parseHubJson(pack, "t").costs!;
    expect(read.currency).toBe("EURO-DOL");
    expect(read.teams.Platform).toEqual({ licencePrice: 19, hourlyCost: 60 });
    expect(({} as Record<string, unknown>).paidSeats).toBeUndefined();
  });
  it("leaves costs out of a team pack when nothing was typed, and an old pack has none", async () => {
    const { DEFAULT_SETTINGS } = await import("@/data/assessment");
    const { parseHubJson, teamPack } = await import("@/data/files");
    expect(teamPack([], [], { ...DEFAULT_SETTINGS, costs: true }, [], { currency: "", teams: {} })).not.toHaveProperty("costs");
    expect(parseHubJson({ schema: "cvh.teampack/2", profiles: [] }, "t").costs).toBeUndefined();
  });
  it("leaves costs and the share of saved time out while \"Costs per team\" is off (ADR-0040)", async () => {
    const { DEFAULT_SETTINGS } = await import("@/data/assessment");
    const { teamPack } = await import("@/data/files");
    const costs = { currency: "EUR", teams: { Platform: { paidSeats: 8 } }, share: 0.5 };
    expect(DEFAULT_SETTINGS.costs).toBe(false);
    expect(teamPack([], [], DEFAULT_SETTINGS, [], costs)).not.toHaveProperty("costs");
    expect(teamPack([], [], { ...DEFAULT_SETTINGS, costs: true }, [], costs)).toHaveProperty("costs.share", 0.5);
  });
});

describe("PR #22 review", () => {
  it("an hourly cost of 0 counts as missing", () => {
    expect(monthlyCost({ paidSeats: 1, licencePrice: 1, creditTotal: 1, trainingHours: 0, practiceHours: 0, hourlyCost: 0 })).toEqual({ missing: ["hourly cost"] });
  });
  it("the newest costs per team win, whatever order packs are loaded in (ADR-0012)", async () => {
    const { mergeCosts, EMPTY_COSTS } = await import("@/data/costs");
    const oct = { currency: "EUR", teams: { A: { paidSeats: 5 }, B: { paidSeats: 2 } } };
    const nov = { currency: "EUR", teams: { A: { paidSeats: 9 } } };
    const octFirst = mergeCosts(mergeCosts(EMPTY_COSTS, oct, "2026-10-31").costs, nov, "2026-11-30");
    const novFirst = mergeCosts(mergeCosts(EMPTY_COSTS, nov, "2026-11-30").costs, oct, "2026-10-31");
    expect(octFirst.costs.teams).toEqual({ A: { paidSeats: 9 }, B: { paidSeats: 2 } });
    expect(novFirst.costs.teams).toEqual(octFirst.costs.teams);
    expect(octFirst.updated).toEqual(["A"]);
    expect(novFirst.kept).toEqual(["A"]);
    expect(novFirst.updated).toEqual(["B"]);
  });
  it("costs typed on the page win over a pack made before they were typed", async () => {
    const { mergeCosts } = await import("@/data/costs");
    const typed = { currency: "EUR", teams: { A: { paidSeats: 5 } }, updated: { A: "2026-12-07T10:00:00Z" } };
    const r = mergeCosts(typed, { currency: "USD", teams: { A: { paidSeats: 9 }, C: { hourlyCost: 40 } } }, "2026-11-30T00:00:00Z");
    expect(r.costs.teams).toEqual({ A: { paidSeats: 5 }, C: { hourlyCost: 40 } });
    expect(r.costs.currency).toBe("EUR");
    expect(r.kept).toEqual(["A"]);
  });
  it("a team called __proto__ stays an ordinary key", async () => {
    const { mergeCosts, EMPTY_COSTS } = await import("@/data/costs");
    const incoming = JSON.parse('{"currency":"","teams":{"__proto__":{"paidSeats":1}}}');
    const r = mergeCosts(EMPTY_COSTS, incoming, "2026-11-30");
    expect(Object.getPrototypeOf(r.costs.teams)).toBe(Object.prototype);
    expect(Object.hasOwn(r.costs.teams, "__proto__")).toBe(true);
  });
  it("stamps are compared as times, not as text", async () => {
    const { mergeCosts } = await import("@/data/costs");
    const typed = { currency: "", teams: { A: { paidSeats: 5 } }, updated: { A: "2026-12-07T10:00:00Z" } };
    // 11:00 at +02:00 is 09:00 UTC: older than the page's costs, though it sorts later as text.
    const r = mergeCosts(typed, { currency: "", teams: { A: { paidSeats: 9 } }, updated: { A: "2026-12-07T11:00:00+02:00" } });
    expect(r.kept).toEqual(["A"]);
  });
  it("a bad stamp counts as missing", async () => {
    const { mergeCosts, stampTime } = await import("@/data/costs");
    expect(stampTime("zzz")).toBeUndefined();
    expect(stampTime("2026-11-30")).toBeTypeOf("number");
    // Only ISO 8601 with a zone: "1" and a time with no zone would parse leniently, or in the browser's time zone.
    for (const lenient of ["1", "2026", "2026-12-07T10:00:00", "Dec 7 2026", "2026-12-07 10:00Z", "2026-13-45"]) expect(stampTime(lenient), lenient).toBeUndefined();
    for (const ok of ["2026-12-07T10:00Z", "2026-12-07T10:00:00.123Z", "2026-12-07T11:00:00+02:00"]) expect(stampTime(ok), ok).toBeTypeOf("number");
    const typed = { currency: "", teams: { A: { paidSeats: 5 } }, updated: { A: "2026-12-07T10:00:00Z" } };
    // "zzz" sorts after any date as text; as a missing stamp it never beats a real one.
    const bad = mergeCosts(typed, { currency: "", teams: { A: { paidSeats: 9 } }, updated: { A: "zzz" } }, "zzz");
    expect(bad.kept).toEqual(["A"]);
    // A bad team stamp falls back to the pack's createdAt, and no bad stamp is stored.
    const fallback = mergeCosts(typed, { currency: "", teams: { A: { paidSeats: 9 } }, updated: { A: "zzz" } }, "2026-12-08T00:00:00Z");
    expect(fallback.updated).toEqual(["A"]);
    expect(fallback.costs.updated).toEqual({ A: "2026-12-08T00:00:00Z" });
  });
  it("a team pack drops bad stamps and a bad createdAt", async () => {
    const { parseHubJson } = await import("@/data/files");
    const res = parseHubJson({ schema: "cvh.teampack/2", createdAt: "not a date", profiles: [],
      costs: { currency: "EUR", teams: { A: { paidSeats: 2 }, B: { paidSeats: 3 } }, updated: { A: "nope", B: "2026-11-30T00:00:00Z" } } }, "t");
    expect(res.createdAt).toBeUndefined();
    expect(res.costs?.updated).toEqual({ B: "2026-11-30T00:00:00Z" });
  });
});

describe("costs from packs (step 5b)", () => {
  it("hasCosts is true only with a typed cost", async () => {
    const { hasCosts } = await import("@/data/costs");
    expect(hasCosts({ currency: "EUR", teams: {} })).toBe(false);
    expect(hasCosts({ currency: "EUR", teams: { A: {} } })).toBe(false);
    expect(hasCosts({ currency: "", teams: { A: { paidSeats: 3 } } })).toBe(true);
  });
  it("currencyChoices lists each label once, page first, comparing packs with each other too (PR #27 review)", async () => {
    const { currencyChoices } = await import("@/data/costs");
    expect(currencyChoices("", ["EUR", "USD"])).toEqual(["EUR", "USD"]);
    expect(currencyChoices("eur", ["EUR", " usd "])).toEqual(["eur", "usd"]);
    expect(currencyChoices("", ["EUR", "eur"])).toEqual(["EUR"]);
    expect(currencyChoices("EUR", ["USD", "CZK"])).toEqual(["EUR", "USD", "CZK"]);
    expect(currencyChoices("", [])).toEqual([]);
  });
  it("sameCurrency ignores case and spaces, and an empty label matches", async () => {
    const { sameCurrency } = await import("@/data/costs");
    expect(sameCurrency("eur", " EUR ")).toBe(true);
    expect(sameCurrency("", "USD")).toBe(true);
    expect(sameCurrency("EUR", "USD")).toBe(false);
  });
  it("a team pack with costs but no profiles or usage keeps its costs", async () => {
    const { parseHubJson } = await import("@/data/files");
    const res = parseHubJson({ schema: "cvh.teampack/2", createdAt: "2026-12-01T00:00:00Z", profiles: [], metrics: [],
      costs: { currency: "EUR", teams: { Kestrel: { paidSeats: 4, licencePrice: 19 } } } }, "t");
    expect(res.error).toBeUndefined();
    expect(res.profiles).toEqual([]);
    expect(res.costs?.teams.Kestrel).toEqual({ paidSeats: 4, licencePrice: 19 });
  });
});
