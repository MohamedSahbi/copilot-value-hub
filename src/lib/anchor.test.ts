import { describe, expect, it } from "vitest";
import { anchorOf, pendingAnchor, takeAnchorFromAddress } from "@/lib/anchor";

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
    expect(calls).toEqual(["/hub/#/"]);
  });
  it("does nothing for a route", () => {
    const calls: string[] = [];
    expect(takeAnchorFromAddress({ hash: "#/?circle=Otters", pathname: "/", search: "" }, { replaceState: () => { calls.push("x"); } })).toBeUndefined();
    expect(calls).toEqual([]);
  });
});
