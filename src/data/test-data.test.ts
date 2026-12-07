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
