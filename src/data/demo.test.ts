import { describe, expect, it } from "vitest";
import { SAMPLE_RESPONSES, type Response } from "@/data/assessment";
import { EMPTY_COSTS, mergeCosts, stampTime, type Costs } from "@/data/costs";
import type { UserMetric } from "@/data/usage";
import { DEMO_METRICS, DEMO_PROFILE_ID, DEMO_STAMP, addDemo, hasDemo, inDemo, isSample, mergeOverDemo, nothingLoaded, ownCosts, removeDemo, withDemo, withoutDemo } from "@/data/demo";

const own: Response = { ...SAMPLE_RESPONSES[0], id: "mine-1", handle: "dev-ana-sample", name: "Ana" };

describe("demo", () => {
  it("is off until asked for, and on once the sample people are added", () => {
    expect(inDemo([])).toBe(false);
    expect(inDemo([own])).toBe(false);
    expect(inDemo(withDemo([]))).toBe(true);
  });

  it("adds every sample person once and keeps what the person added", () => {
    const once = withDemo([own]);
    expect(once).toHaveLength(SAMPLE_RESPONSES.length + 1);
    expect(withDemo(once)).toHaveLength(once.length);
    expect(once).toContain(own);
  });

  it("leaving takes out only the sample people", () => {
    expect(withoutDemo(withDemo([own]))).toEqual([own]);
    expect(withoutDemo(withDemo([]))).toEqual([]);
  });

  it("offers a sample profile that is part of the demo", () => {
    const r = SAMPLE_RESPONSES.find((x) => x.id === DEMO_PROFILE_ID);
    expect(r).toBeDefined();
    expect(isSample(r!)).toBe(true);
    expect(isSample(own)).toBe(false);
  });

  it("counts profiles, usage rows and typed costs as something loaded", () => {
    expect(nothingLoaded({ records: [], metrics: [], costs: EMPTY_COSTS })).toBe(true);
    expect(nothingLoaded({ records: [own], metrics: [], costs: EMPTY_COSTS })).toBe(false);
    expect(nothingLoaded({ records: [], metrics: [{}], costs: EMPTY_COSTS })).toBe(false);
  });
});

describe("demo usage and costs", () => {
  const empty = { records: [] as Response[], metrics: [] as UserMetric[], costs: EMPTY_COSTS };

  it("adds usage for the sample handles, with one seat holder left without a row", () => {
    const d = addDemo(empty);
    expect(d.metrics).toEqual(DEMO_METRICS);
    const handles = new Set(SAMPLE_RESPONSES.map((r) => r.handle));
    expect(d.metrics.every((m) => handles.has(m.login))).toBe(true);
    expect(d.metrics.length).toBe(SAMPLE_RESPONSES.length - 1);
    expect(d.metrics.every((m) => m.activeDays <= m.days)).toBe(true);
  });

  it("adds costs for every sample team, in EUR, with at least one paid seat per person", () => {
    const d = addDemo(empty);
    expect(d.costs.currency).toBe("EUR");
    const teams = new Set(SAMPLE_RESPONSES.map((r) => r.team));
    expect(new Set(Object.keys(d.costs.teams))).toEqual(teams);
    for (const t of teams) expect(d.costs.teams[t].paidSeats).toBeGreaterThanOrEqual(SAMPLE_RESPONSES.filter((r) => r.team === t).length);
    expect(hasDemo(d)).toBe(true);
  });

  it("leaves what the person loaded as it is, and takes back only its own parts", () => {
    const mine: UserMetric = { login: "TBROZ", days: 5, activeDays: 5, usedAgent: false, usedChat: true, lastDay: "2026-11-05" };
    const costs: Costs = { currency: "USD", teams: { "Customer Portal": { paidSeats: 9 } }, updated: { "Customer Portal": "2026-12-01T00:00:00Z" } };
    const start = { records: [own], metrics: [mine], costs };
    const d = addDemo(start);
    expect(d.metrics.filter((m) => m.login.toLowerCase() === "tbroz")).toEqual([mine]);
    expect(d.costs.teams["Customer Portal"]).toEqual({ paidSeats: 9 });
    expect(d.costs.currency).toBe("USD");
    expect(removeDemo(d)).toEqual({ records: [own], metrics: [mine], costs });
  });

  it("keeps a demo team's costs once the person types over them, and drops the demo's currency with the rest", () => {
    const d = addDemo(empty);
    const typed = { ...d, costs: { ...d.costs, teams: { ...d.costs.teams, "Fleet Insights": { paidSeats: 6 } }, updated: { ...d.costs.updated, "Fleet Insights": "2026-12-07T10:00:00Z" } } };
    const left = removeDemo(typed);
    expect(Object.keys(left.costs.teams)).toEqual(["Fleet Insights"]);
    expect(left.costs.currency).toBe("EUR");
    const gone = removeDemo(d);
    expect(gone.costs).toEqual({ currency: "", teams: {}, updated: {} });
    expect(nothingLoaded(gone)).toBe(true);
    expect(hasDemo(gone)).toBe(false);
  });

  it("is older than any loaded pack, so a pack's costs replace the demo's", () => {
    expect(stampTime(DEMO_STAMP)).toBeLessThan(stampTime("2026-01-01T00:00:00Z")!);
  });
});

describe("loading a team pack's costs during the demo", () => {
  const demo = addDemo({ records: [] as Response[], metrics: [] as UserMetric[], costs: EMPTY_COSTS }).costs;

  it("weighs the pack's currency only against your own: the demo's EUR gives way", () => {
    expect(ownCosts(demo)).toEqual({ currency: "", teams: {}, updated: {} });
    const res = mergeOverDemo(demo, { currency: "USD", teams: { "Team Heron": { paidSeats: 3 } } }, "2026-12-01T00:00:00Z");
    expect(res.costs.currency).toBe("USD");
    expect(res.costs.teams["Team Heron"]).toEqual({ paidSeats: 3 });
    expect(res.costs.teams["Fleet Insights"]).toEqual(demo.teams["Fleet Insights"]);
  });

  it("replaces a demo team even when the pack has no stamps at all, and keeps it after leaving", () => {
    const res = mergeOverDemo(demo, { currency: "EUR", teams: { "Customer Portal": { paidSeats: 9 } } });
    expect(res.updated).toEqual(["Customer Portal"]);
    expect(res.kept).toEqual([]);
    expect(res.costs.teams["Customer Portal"]).toEqual({ paidSeats: 9 });
    expect(ownCosts(res.costs).teams).toEqual({ "Customer Portal": { paidSeats: 9 } });
  });

  it("without the demo, works exactly like mergeCosts", () => {
    const mine: Costs = { currency: "EUR", teams: { A: { paidSeats: 2 } }, updated: { A: "2026-12-05T00:00:00Z" } };
    const pack: Costs = { currency: "EUR", teams: { A: { paidSeats: 7 }, B: { paidSeats: 1 } } };
    expect(mergeOverDemo(mine, pack, "2026-11-01T00:00:00Z")).toEqual(mergeCosts(mine, pack, "2026-11-01T00:00:00Z"));
  });
});
