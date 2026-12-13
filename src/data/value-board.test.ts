import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, SAMPLE_RESPONSES, type HubSettings, type Response } from "@/data/assessment";
import type { DeliveryRecord, Surface, ToolActivityDay } from "@/data/canonical";
import { EMPTY_COSTS, type Costs } from "@/data/costs";
import { addDemo } from "@/data/demo";
import { costLine, deliveryWeeks, delivered, relChange, timeSaved, valueBoard, type ValueBoardInput } from "@/data/value-board";

const person = (handle: string, team: string, answers: Response["answers"] = {}): Response =>
  ({ ...SAMPLE_RESPONSES[0], id: handle, handle, team, answers, fluency: undefined });
const days = (login: string, surfaces: Surface[], from: string, n: number): ToolActivityDay[] =>
  Array.from({ length: n }, (_, i) => ({
    person_key: login, tool: "github-copilot", surfaces, credits_used: null, vendor_phase: null,
    date: new Date(Date.parse(`${from}T00:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10),
  }));
const week = (team: string, week_start: string, over: Partial<DeliveryRecord> = {}): DeliveryRecord => ({
  team_key: team, repo_key: null, week_start, prs_merged: 10, pr_size_median: 100, pr_size_p90: 400, review_hours_median: 4, review_hours_p90: 20,
  lead_time_hours_median: 72, deploys: 4, change_failure_rate: 0.25, rework_rate: null, incidents: null, vuln_fix_days_median: null, share_new_work: null, reviews_per_reviewer: null, prs_unreviewed: null, ...over,
});
/** Mondays from 31 Aug 2026. */
const monday = (i: number) => new Date(Date.parse("2026-08-31T00:00:00Z") + i * 7 * 86_400_000).toISOString().slice(0, 10);
const input = (over: Partial<ValueBoardInput> = {}, settings: Partial<HubSettings> = {}): ValueBoardInput => ({
  records: [], activity: [], delivery: [], scopes: [], metrics: [], costs: EMPTY_COSTS, handleLinks: [], ...over, settings: { ...DEFAULT_SETTINGS, ...settings },
});

const heron = ["a", "b", "c", "d", "e"].map((h) => person(h, "Heron", { d1: "2-4" }));
// Everyone used Copilot all 13 weeks.
const usage = heron.flatMap((p) => days(p.handle!, ["completion"], "2026-08-31", 91));

describe("deliveryWeeks", () => {
  it("takes the latest 4 weeks and the first 4, and no start while they overlap", () => {
    const rows = Array.from({ length: 13 }, (_, i) => ({ week_start: monday(i) }));
    expect(deliveryWeeks(rows)).toEqual({ now: { from: monday(9), to: "2026-11-29" }, start: { from: monday(0), to: "2026-09-27" } });
    expect(deliveryWeeks(rows.slice(0, 7))!.start).toBeNull();
    expect(deliveryWeeks([])).toBeNull();
  });
});

describe("delivered: OUT-01, OC-01 and OC-02 from the delivery file (decision 203)", () => {
  const rows = Array.from({ length: 13 }, (_, i) => week("Heron", monday(i), i >= 9 ? { prs_merged: 15, lead_time_hours_median: 48, change_failure_rate: 0 } : {}));
  it("divides merged PRs by people who used Copilot and by 4 weeks, now and at the start", () => {
    const d = delivered(input({ records: heron, activity: usage, delivery: rows }), 5)!;
    expect(d.byTeam).toBe(true);
    expect(d.output.now).toEqual({ ok: true, value: { prs: 60, people: 5, perPerson: 3, size: 100 } });
    expect(d.output.start).toMatchObject({ prs: 40, perPerson: 2 });
    expect(d.leadTime).toEqual({ now: { ok: true, value: 48 }, start: 72 });
    expect(d.failures).toEqual({ now: { ok: true, value: 0 }, start: 0.25 });
  });
  it("shows no per-person number under N people, and never the count (AT-02)", () => {
    const d = delivered(input({ records: heron.slice(0, 4), activity: usage.filter((x) => x.person_key !== "e"), delivery: rows }), 5)!;
    expect(d.output.now).toEqual({ ok: false, reason: "too-few-people" });
  });
  it("needs 20 merged PRs in the 4 weeks", () => {
    const few = rows.map((r) => ({ ...r, prs_merged: 4 }));
    const d = delivered(input({ records: heron, activity: usage, delivery: few }), 5)!;
    expect(d.output.now).toEqual({ ok: false, reason: "too-few-prs" });
    expect(d.leadTime.now).toEqual({ ok: false, reason: "too-few-prs" });
  });
  it("says which column is empty when the kit hasn't filled lead time or deployments", () => {
    const empty = rows.map((r) => ({ ...r, lead_time_hours_median: null, change_failure_rate: null }));
    const d = delivered(input({ records: heron, activity: usage, delivery: empty }), 5)!;
    expect(d.leadTime.now).toEqual({ ok: false, reason: "no-data" });
    expect(d.failures.now).toEqual({ ok: false, reason: "no-data" });
  });
  it("weighs failed releases by deployments when every week gives them", () => {
    const two = [week("Heron", monday(0), { prs_merged: 20, deploys: 1, change_failure_rate: 1 }), week("Heron", monday(1), { deploys: 9, change_failure_rate: 0 })];
    expect(delivered(input({ records: heron, activity: usage, delivery: two }), 5)!.failures.now).toEqual({ ok: true, value: 0.1 });
  });
  it("counts everyone in the usage export when no profile matches the file's teams, and says so", () => {
    const d = delivered(input({ records: [], activity: usage, delivery: rows }), 5)!;
    expect(d.byTeam).toBe(false);
    expect(d.output.now).toMatchObject({ ok: true, value: { people: 5 } });
  });
  it("applies N people to time to ship and failed releases too, not only per person (ADR-0044, PR #64 review)", () => {
    const two = heron.slice(0, 2);
    const d = delivered(input({ records: two, activity: usage.filter((x) => two.some((p) => p.handle === x.person_key)), delivery: rows }), 5)!;
    expect(d.output.now).toEqual({ ok: false, reason: "too-few-people" });
    expect(d.leadTime.now).toEqual({ ok: false, reason: "too-few-people" });
    expect(d.failures.now).toEqual({ ok: false, reason: "too-few-people" });
    // With no profiles and no usage, the board can't tell how many people are behind the file: nothing shows.
    expect(delivered(input({ delivery: rows }), 5)!.leadTime.now).toEqual({ ok: false, reason: "no-usage" });
  });
  it("shows no start when the first 4 weeks have too few PRs, while the latest show", () => {
    const thin = rows.map((r, i) => (i < 4 ? { ...r, prs_merged: 2 } : r));
    const d = delivered(input({ records: heron, activity: usage, delivery: thin }), 5)!;
    expect(d.output.now.ok).toBe(true);
    expect(d.output.start).toBeNull();
    expect(d.leadTime.start).toBeNull();
  });
  it("is null without a delivery file", () => {
    expect(delivered(input({ records: heron, activity: usage }), 5)).toBeNull();
  });
});

describe("timeSaved (EXP-01)", () => {
  it("takes the middle person's band and how many answered", () => {
    const people = [person("a", "H", { d1: "1-2" }), person("b", "H", { d1: "2-4" }), person("c", "H", { d1: "4-8" }), person("d", "H", { d1: "2-4" }), person("e", "H", { d1: "2-4" }), person("f", "H")];
    expect(timeSaved(people, 5)).toEqual({ ok: true, value: { low: 2, mid: 3, high: 4, answered: 5, of: 6 } });
    expect(timeSaved(people.slice(0, 4), 5)).toEqual({ ok: false, reason: "too-few-people" });
    expect(timeSaved([person("x", "H")], 5)).toEqual({ ok: false, reason: "no-data" });
  });
});

describe("costLine: break-even and ROI with the share (ADR-0040, decisions 119 and 201)", () => {
  // AT-06: monthly cost 10,000, 100 people who answered, hourly cost 60.
  const hundred = Array.from({ length: 100 }, (_, i) => person(`p${i}`, "Alpha", { d1: "2-4" }));
  const costs: Costs = { currency: "EUR", teams: { Alpha: { paidSeats: 100, licencePrice: 100, creditTotal: 0, trainingHours: 0, practiceHours: 0, hourlyCost: 60 } } };
  const base = input({ records: hundred, costs }, { costs: true });

  it("AT-06: break-even is 10,000 ÷ (100 × 4.33 × 60) = 0.38 hours", () => {
    const c = costLine(base, hundred, [])!;
    expect(c.total).toBe(10000);
    expect(c.breakEven).toBeCloseTo(0.385, 3);
    expect(c.above).toBe(100);
  });
  it("AT-07: no ROI until the share is set", () => {
    expect(costLine(base, hundred, [])!.roi).toBeNull();
  });
  it("ROI uses the share: (hours × 4.33 × hourly cost × share − cost) ÷ cost", () => {
    const c = costLine({ ...base, costs: { ...costs, share: 0.5 } }, hundred, [])!;
    // 100 people × 3 hours × 4.33 × 60 = 77,940; half of it is 38,970.
    expect(c.roi![1]).toBeCloseTo((77940 * 0.5 - 10000) / 10000, 6);
    expect(c.roi![0]).toBeLessThan(c.roi![1]);
  });
  it("AT-08: no cost per merged PR under 20 merged PRs", () => {
    const rows = [0, 1, 2, 3].map((i) => week("Alpha", monday(i), { prs_merged: i === 0 ? 2 : 4 }));
    expect(costLine(base, hundred, rows)!.perPr).toBeNull();
    const more = rows.map((r) => ({ ...r, prs_merged: 10 }));
    expect(costLine(base, hundred, more)!.perPr).toBeCloseTo(10000 / ((40 * 4.33) / 4), 6);
  });
  it("names the teams whose hourly cost comes from a band (B3c)", () => {
    expect(costLine(base, hundred, [])!.estimated).toEqual([]);
    const banded = { ...costs, teams: { Alpha: { ...costs.teams.Alpha, hourlyCost: 75, hourlyBand: 120_000 } } };
    const c = costLine({ ...base, costs: banded }, hundred, [])!;
    expect(c.estimated).toEqual([{ team: "Alpha", band: 120_000 }]);
    expect(c.breakEven).toBeCloseTo(10000 / (100 * 4.33 * 75), 6);
  });
  it("splits the cost into seats and credits (typed) and training and practice (hours × hourly cost), decision 228", () => {
    const withHours = { ...costs, teams: { Alpha: { ...costs.teams.Alpha, creditTotal: 500, trainingHours: 2, practiceHours: 3, hourlyBand: 120_000 } } };
    const c = costLine({ ...base, costs: withHours }, hundred, [])!;
    expect(c.seatsAndCredits).toBe(10500);
    expect(c.trainingAndPractice).toBe(c.total - 10500);
    expect(c.trainingAndPractice).toBeGreaterThan(0);
  });
  it("shows nothing while Costs per team is off", () => {
    expect(costLine({ ...base, settings: { ...base.settings, costs: false } }, hundred, [])).toBeNull();
  });
  it("names a team with costs that can't count yet", () => {
    const c = costLine({ ...base, costs: { ...costs, teams: { ...costs.teams, Beta: { paidSeats: 5 } } } }, [...hundred, ...Array.from({ length: 5 }, (_, i) => person(`b${i}`, "Beta"))], [])!;
    expect(c.left).toEqual([{ team: "Beta", why: expect.stringMatching(/^missing licence price/) }]);
  });
});

describe("valueBoard", () => {
  it("fills every part from the demo, with a phase baseline for every team together", () => {
    const settings = { ...DEFAULT_SETTINGS, costs: true };
    const demo = addDemo({ records: [] as Response[], metrics: [], costs: EMPTY_COSTS, delivery: [] as DeliveryRecord[], stories: [], activity: [] as ToolActivityDay[], scopes: [], settings, handleLinks: [] });
    const v = valueBoard(demo);
    expect(v.delivered?.output.now.ok).toBe(true);
    expect(v.delivered?.leadTime.now.ok).toBe(true);
    expect(v.timeSaved.ok).toBe(true);
    expect(v.movement?.baseline).not.toBeNull();
    expect(v.cost?.teams.length).toBeGreaterThan(0);
  });
  it("shows one team's people, delivery and cost when the picker names it (B5b)", () => {
    const settings = { ...DEFAULT_SETTINGS, costs: true };
    const demo = addDemo({ records: [] as Response[], metrics: [], costs: EMPTY_COSTS, delivery: [] as DeliveryRecord[], stories: [], activity: [] as ToolActivityDay[], scopes: [], settings, handleLinks: [] });
    const all = valueBoard(demo);
    const one = valueBoard(demo, ["Customer Portal"]);
    expect(one.people).toBe(5);
    expect(one.people).toBeLessThan(all.people);
    expect(one.cost?.teams).toEqual(["Customer Portal"]);
    expect(one.cost!.total).toBeLessThan(all.cost!.total);
    expect(one.delivered?.teams).toBe(1);
  });
  it("relChange is null without a start", () => {
    expect(relChange(3, 2)).toBe(0.5);
    expect(relChange(3, null)).toBeNull();
    expect(relChange(3, 0)).toBeNull();
  });
});
