import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EVENTS, PAGES, countPage, countUrl, setStatsForTest, track, type PageId } from "@/lib/stats";
import { cleanStatsCode } from "@/lib/stats-code";

describe("GoatCounter statistics (ADR-0024)", () => {
  let sent: string[];
  beforeEach(() => {
    sent = [];
    setStatsForTest({ send: (url) => sent.push(url), code: "demo-site" });
    // An invite in the address names a Circle and a team: none of it may leave the browser.
    vi.stubGlobal("location", { href: "https://example.test/#/?circle=Secret%20Circle&team=Blue%20Squad&view=person", hash: "#/?circle=Secret%20Circle&team=Blue%20Squad&view=person", pathname: "/", search: "" });
    vi.stubGlobal("document", { title: "Secret Circle", referrer: "https://intranet.example.test/Blue-Squad" });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("never sends the address, the invite hash, a Circle or a team name", () => {
    for (const id of Object.keys(PAGES) as PageId[]) countPage(id);
    for (const e of EVENTS) track(e);
    expect(sent.length).toBe(Object.keys(PAGES).length + EVENTS.length);
    for (const url of sent) {
      expect(url).not.toMatch(/secret|blue|circle=|team=|view=|%23|#|example\.test|referrer/i);
      const u = new URL(url);
      expect(u.origin).toBe("https://demo-site.goatcounter.com");
      expect(u.pathname).toBe("/count");
      expect([...u.searchParams.keys()].sort()).toEqual(["e", "p", "rnd", "t"]);
    }
  });

  it("sends a fixed page name per tab, and the event name as an event", () => {
    countPage("data");
    track("fluency-attached");
    const [page, event] = sent.map((s) => new URL(s).searchParams);
    expect(page.get("p")).toBe("/files-and-data");
    expect(page.get("e")).toBe("false");
    expect(event.get("p")).toBe("fluency-attached");
    expect(event.get("e")).toBe("true");
  });

  it("counts a page once when it is opened again in a row", () => {
    countPage("reference"); countPage("reference"); countPage("settings"); countPage("reference");
    expect(sent.map((s) => new URL(s).searchParams.get("p"))).toEqual(["/reference", "/settings", "/reference"]);
  });

  it("sends nothing without a site code (self-hosted builds)", () => {
    setStatsForTest({ code: undefined });
    countPage("settings");
    track("profile-file-opened");
    expect(sent).toEqual([]);
  });

  it("refuses an event name that is not in the list, and a tab that has no page name", () => {
    track("handle-octocat" as never);
    countPage("new-tab" as never);
    countPage("__proto__" as never);
    expect(sent).toEqual([]);
  });

  it("page and event names are fixed words, never data", () => {
    for (const name of [...Object.values(PAGES), ...EVENTS]) expect(name).toMatch(/^\/?[a-z]+(?:-[a-z]+)*$/);
  });

  it("the sender never reads the address, the title or the referrer", () => {
    const src = readFileSync(path.resolve(__dirname, "stats.ts"), "utf8").replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, "");
    expect(src).not.toMatch(/\blocation\b|\bdocument\b|\bhistory\b|(?<!no-)referrer\b(?!Policy)/);
  });

  it("builds the /count address with only the name and a cache buster", () => {
    expect(countUrl("demo-site", "/settings", false, "abc")).toBe("https://demo-site.goatcounter.com/count?p=%2Fsettings&t=%2Fsettings&e=false&rnd=abc");
  });
});

describe("cleanStatsCode", () => {
  it("accepts a GoatCounter site code and turns statistics off for anything else", () => {
    expect(cleanStatsCode("copilot-value-hub")).toBe("copilot-value-hub");
    expect(cleanStatsCode(" Demo ")).toBe("demo");
    for (const bad of [undefined, "", "a.b", "evil.com/x", "-x", "x".repeat(51), 42]) expect(cleanStatsCode(bad)).toBeUndefined();
  });
});
