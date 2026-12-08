import { describe, expect, it } from "vitest";
import { anchorOf, pendingAnchor, routeOf, takeAnchorFromAddress } from "@/lib/anchor";

describe("in-page anchors opened from the address (PR #20 review)", () => {
  it("knows section anchors and #work, and leaves routes alone", () => {
    expect(anchorOf("#sec-Credits-usage")).toBe("sec-Credits-usage");
    expect(anchorOf("#work")).toBe("work");
    for (const h of ["", "#", "#/", "#/?circle=x", "#sec-", "#sec-a/b", "#other", "#sec-<img>"]) expect(anchorOf(h), h).toBeUndefined();
  });
  it("swaps the anchor for the home route before the router reads it", () => {
    const calls: string[] = [];
    const id = takeAnchorFromAddress({ hash: "#sec-About", pathname: "/hub/", search: "" }, { replaceState: (_d, _t, url) => { calls.push(String(url)); } });
    expect(id).toBe("sec-About");
    expect(pendingAnchor()).toBe("sec-About");
    expect(calls).toEqual(["/hub/#/explore"]);
  });
  it("opens the page that holds the anchor: Reference for KPIs, the first visit for #work", () => {
    expect(anchorOf("#kpi-out-01")).toBe("kpi-out-01");
    expect(routeOf("kpi-out-01")).toBe("#/reference");
    expect(routeOf("ref-references")).toBe("#/reference");
    expect(routeOf("sec-About")).toBe("#/explore");
    expect(routeOf("work")).toBe("#/");
  });
  it("does nothing for a route", () => {
    const calls: string[] = [];
    expect(takeAnchorFromAddress({ hash: "#/?circle=Otters", pathname: "/", search: "" }, { replaceState: () => { calls.push("x"); } })).toBeUndefined();
    expect(calls).toEqual([]);
  });
});
