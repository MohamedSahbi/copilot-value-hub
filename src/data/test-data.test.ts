import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { extractFluency, parseHubJson, parseNdjson, summarizeMetrics } from "@/data/files";
import { sameExport } from "@/data/fluency";

// The hand-check files in test-data/numbers-and-privacy/ (step 5b) read as their README says.
const dir = new URL("../../test-data/numbers-and-privacy/", import.meta.url);
const json = (f: string) => JSON.parse(readFileSync(new URL(f, dir), "utf8")) as unknown;

describe("test-data/numbers-and-privacy", () => {
  it("the two Fluency files are two machines, not the same export", () => {
    const work = extractFluency(json("fluency-work-laptop.json"), "fluency-work-laptop.json");
    const home = extractFluency(json("fluency-home-laptop.json"), "fluency-home-laptop.json");
    expect(work.categories?.map((c) => c.stage)).toEqual(home.categories?.map((c) => c.stage));
    expect(work.generatedAt).toBeUndefined();
    expect(sameExport(work, home)).toBe(false);
  });
  it("the cost-only packs keep their costs and currencies", () => {
    const eur = parseHubJson(json("team-pack-costs-only-eur.json"), "t");
    const usd = parseHubJson(json("team-pack-costs-only-usd.json"), "t");
    expect(eur.error).toBeUndefined();
    expect(eur.profiles).toEqual([]);
    expect(eur.costs?.currency).toBe("EUR");
    expect(Object.keys(eur.costs?.teams ?? {})).toEqual(["Customer Portal", "Fleet Insights"]);
    expect(usd.costs?.currency).toBe("USD");
  });
  it("the usage file has no credits, and one person has no code generations", () => {
    const rows = summarizeMetrics(parseNdjson(readFileSync(new URL("usage-customer-portal-no-credits.ndjson", dir), "utf8")).lines);
    expect(rows.map((r) => r.login).sort()).toEqual(["lvesela", "mholub", "rnovak", "tbroz"]);
    expect(rows.every((r) => r.credits === undefined)).toBe(true);
    expect(rows.find((r) => r.login === "rnovak")).not.toHaveProperty("generations");
  });
  it("the profile file has no handle", () => {
    const res = parseHubJson(json("profile-without-handle.json"), "t");
    expect(res.profiles).toHaveLength(1);
    expect(res.profiles[0].handle).toBeUndefined();
  });
});

// The hand-check files in test-data/landing-and-demo/ read as their README says.
describe("test-data/landing-and-demo", () => {
  const demoDir = new URL("../../test-data/landing-and-demo/", import.meta.url);
  const read = (f: string) => readFileSync(new URL(f, demoDir), "utf8");
  it("has three Team Heron profiles and usage for the same three handles", () => {
    const handles = ["kite-dev-sample", "wren-dev-sample", "lark-lead-sample"];
    for (const h of handles) {
      const res = parseHubJson(JSON.parse(read(`profile-${h}.json`)) as unknown, "t");
      expect(res.error).toBeUndefined();
      expect(res.profiles.map((p) => [p.handle, p.team])).toEqual([[h, "Team Heron"]]);
    }
    const rows = summarizeMetrics(parseNdjson(read("usage-team-heron.ndjson")).lines);
    expect(rows.map((r) => r.login).sort()).toEqual([...handles].sort());
  });
});

describe("test-data/landing-and-demo/sample-profiles-only.json", () => {
  it("holds the demo's people and nothing else, so it shows the board without the demo's usage and costs", async () => {
    const { SAMPLE_RESPONSES } = await import("@/data/assessment");
    const res = parseHubJson(JSON.parse(readFileSync(new URL("../../test-data/landing-and-demo/sample-profiles-only.json", import.meta.url), "utf8")) as unknown, "t");
    expect(res.error).toBeUndefined();
    expect(res.settings).toBeUndefined();
    expect(res.costs).toBeUndefined();
    expect(res.metrics ?? []).toEqual([]);
    expect(res.profiles.map((p) => p.id)).toEqual(SAMPLE_RESPONSES.map((p) => p.id));
    expect(res.profiles.map((p) => p.answers)).toEqual(SAMPLE_RESPONSES.map((p) => p.answers));
  });
});
