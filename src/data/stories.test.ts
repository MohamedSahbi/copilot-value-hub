import { describe, expect, it } from "vitest";
import { parseHubJson, teamPack } from "@/data/files";
import { DEFAULT_SETTINGS } from "@/data/assessment";
import { cleanStory, mergeStories, parseStories, storiesSummary, type ValueStory } from "@/data/stories";

const story = (over: Partial<ValueStory> = {}): ValueStory => ({
  id: "s1", title: "Release notes by an agent", team: "Heron", type: "Time back", problem: "Half a day each sprint.", low: 1000, high: 3000, evidence: "", added: "2026-11-01", ...over,
});

describe("value stories (OC-06)", () => {
  it("keeps a story with a title, a team, a kind and a range from low to high", () => {
    expect(cleanStory(story())).toEqual(story());
    expect(cleanStory(story({ title: " " }))).toBeNull();
    expect(cleanStory(story({ low: 5, high: 2 }))).toBeNull();
    expect(cleanStory({ ...story(), type: "Vibes" })).toBeNull();
    expect(cleanStory(story({ low: -1 }))).toBeNull();
    expect(cleanStory(story({ high: 2e9 }))).toBeNull();
  });
  it("cuts long text, keeps it as text, and replaces a story with the same id", () => {
    expect(cleanStory(story({ title: "x".repeat(200) }))!.title).toHaveLength(80);
    expect(cleanStory(story({ problem: "<img src=x onerror=alert(1)>" }))!.problem).toBe("<img src=x onerror=alert(1)>");
    expect(mergeStories([story()], [story({ title: "New" })]).map((s) => s.title)).toEqual(["New"]);
  });
  it("sums the ranges and never adds them to anything else", () => {
    expect(storiesSummary([story(), story({ id: "s2", low: 500, high: 500, type: "Quality" })])).toEqual({ count: 2, low: 1500, high: 3500, types: ["Time back", "Quality"] });
  });
  it("travels in the team pack the lead keeps", () => {
    const pack = JSON.parse(JSON.stringify(teamPack([], [], DEFAULT_SETTINGS, [], undefined, { stories: [story()] })));
    expect(parseHubJson(pack, "t").stories).toEqual([story()]);
    expect(parseStories([story(), { bad: true }])).toEqual([story()]);
  });
});
