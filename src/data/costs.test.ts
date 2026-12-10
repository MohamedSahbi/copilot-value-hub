import { describe, expect, it } from "vitest";
import { EMPTY_COSTS, hasCostsOrClears, mergeCosts, shareBoxAfter, shareText, type Costs } from "@/data/costs";

const OCT = "2026-10-31T00:00:00Z", NOV = "2026-11-30T00:00:00Z", DEC = "2026-12-05T00:00:00Z";

describe("mergeCosts: a cleared team", () => {
  const cleared: Costs = { currency: "EUR", teams: { A: {} }, updated: { A: DEC } };
  const older: Costs = { currency: "EUR", teams: { A: { paidSeats: 5 } } };

  it("is not filled again by an older pack", () => {
    const res = mergeCosts(cleared, older, NOV);
    expect(res.costs.teams.A).toEqual({});
    expect(res.kept).toEqual(["A"]);
  });

  it("is filled by a newer pack", () => {
    const res = mergeCosts({ ...cleared, updated: { A: OCT } }, older, NOV);
    expect(res.costs.teams.A).toEqual({ paidSeats: 5 });
    expect(res.updated).toEqual(["A"]);
  });

  it("in a newer pack clears older costs on the page", () => {
    const page: Costs = { currency: "EUR", teams: { A: { paidSeats: 5 } }, updated: { A: OCT } };
    const res = mergeCosts(page, cleared);
    expect(res.costs.teams.A).toEqual({});
    expect(res.costs.updated?.A).toBe(DEC);
    expect(res.cleared).toEqual(["A"]);
    expect(res.updated).toEqual([]);
  });

  it("gives the same result in any order", () => {
    const a = mergeCosts(mergeCosts(EMPTY_COSTS, cleared).costs, older, NOV).costs;
    const b = mergeCosts(mergeCosts(EMPTY_COSTS, older, NOV).costs, cleared).costs;
    expect(a.teams).toEqual({ A: {} });
    expect(b.teams).toEqual(a.teams);
  });

  it("an empty team without a stamp is still nothing", () => {
    const page: Costs = { currency: "EUR", teams: { A: { paidSeats: 5 } }, updated: { A: OCT } };
    expect(mergeCosts(page, { currency: "EUR", teams: { A: {} } }, DEC).costs.teams.A).toEqual({ paidSeats: 5 });
  });

  it("a clear loaded on a page with no costs for the team is named as cleared", () => {
    expect(mergeCosts(EMPTY_COSTS, cleared).cleared).toEqual(["A"]);
  });

  it("a pack with only a stamped clear still counts as costs to load", () => {
    expect(hasCostsOrClears(cleared)).toBe(true);
    expect(hasCostsOrClears({ currency: "EUR", teams: { A: {} } })).toBe(false);
    // A pack holding only the share of saved time still loads it (decision 201, PR #64 review).
    expect(hasCostsOrClears({ currency: "", teams: {}, share: 0.5 })).toBe(true);
    expect(hasCostsOrClears(older)).toBe(true);
  });
});

describe("the share of saved time (decision 201)", () => {
  it("a share on this page stays; a pack's share fills only a page without one", () => {
    expect(mergeCosts({ ...EMPTY_COSTS, share: 0.3 }, { ...EMPTY_COSTS, share: 0.6 }).costs.share).toBe(0.3);
    expect(mergeCosts(EMPTY_COSTS, { ...EMPTY_COSTS, share: 0.6 }).costs.share).toBe(0.6);
  });
});

describe("the share box (PR #64 review)", () => {
  it("follows a share from a pack, and keeps what the person is typing", () => {
    expect(shareText(0.5)).toBe("50");
    expect(shareBoxAfter("", 0.6)).toBe("60");
    expect(shareBoxAfter("50", 0.6)).toBe("60");
    expect(shareBoxAfter("50", 0.5)).toBe("50");
    expect(shareBoxAfter("120", undefined)).toBe("120");
    expect(shareBoxAfter("50", undefined)).toBe("");
  });
});
