import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, SAMPLE_RESPONSES } from "@/data/assessment";
import { must } from "@/test-utils";
import { extractFluency, loginOf, metricFor, parseHandles, parseHubJson, parseNdjson, profileFile, summarizeMetrics, teamPack } from "@/data/files";

const ndjson = [
  JSON.stringify({ user_login: "Octo", day: "2026-11-02", user_initiated_interaction_count: 3, code_generation_activity_count: 5, code_acceptance_activity_count: 2, used_chat: true }),
  JSON.stringify({ user_login: "octo", day: "2026-11-03", user_initiated_interaction_count: 0, code_generation_activity_count: 0, code_acceptance_activity_count: 0 }),
  JSON.stringify({ user: { login: "cat" }, day: "2026-11-03", used_agent: true }),
  "not json",
  JSON.stringify({ day: "2026-11-03" }),
  "",
].join("\n");

describe("usage metrics NDJSON", () => {
  it("reads the login from the known field shapes", () => {
    expect(loginOf({ user_login: " a " })).toBe("a");
    expect(loginOf({ login: "b" })).toBe("b");
    expect(loginOf({ user: { login: "c" } })).toBe("c");
    expect(loginOf({ user: "d" })).toBe("d");
    expect(loginOf({})).toBe("");
  });
  it("skips bad lines and lines without a login", () => {
    const { lines, skipped } = parseNdjson(ndjson);
    expect(lines).toHaveLength(3);
    expect(skipped).toBe(2);
  });
  it("sums per person, case-insensitive, and counts only active days as active", () => {
    const metrics = summarizeMetrics(parseNdjson(ndjson).lines);
    const octo = metricFor(metrics, "OCTO");
    expect(octo).toMatchObject({ days: 2, activeDays: 1, interactions: 3, generations: 5, acceptances: 2, usedChat: true, usedAgent: false, lastDay: "2026-11-03" });
    expect(metricFor(metrics, "cat")).toMatchObject({ activeDays: 1, usedAgent: true });
    expect(metricFor(metrics, undefined)).toBeUndefined();
  });
  it("tolerates fields GitHub adds later", () => {
    const line = JSON.stringify({ user_login: "x", day: "2026-11-04", some_new_field: { nested: [1, 2] } });
    expect(summarizeMetrics(parseNdjson(line).lines)[0].days).toBe(1);
  });
});

describe("parseHandles", () => {
  it("splits on spaces, commas and semicolons, strips @ and removes duplicates", () => {
    expect(parseHandles("@a, b;c\n a  d")).toEqual(["a", "b", "c", "d"]);
  });
});

describe("extractFluency (generic JSON)", () => {
  it("keeps numbers and stage labels and drops anything that may name repos, files or people", () => {
    const out = extractFluency({
      score: 3.14159, stage: "Collaborator", repoName: 4, sessionCount: 9, filePath: "/x", title: "secret",
      "C:\\Users\\me": 1, nested: { depth: 2, user_email: 5 }, list: [1, 2],
    }, "f.json");
    const values = must(out.values, "the kept values");
    const keys = values.map((v) => v.key);
    expect(keys).toEqual(["score", "stage", "nested › depth"]);
    expect(values[0].value).toBe(3.14);
    expect(out.fileName).toBe("f.json");
  });
});

describe("profile files and team packs", () => {
  const person = SAMPLE_RESPONSES[0];
  it("reads back a profile file", () => {
    expect(parseHubJson(JSON.parse(JSON.stringify(profileFile(person))), "p")).toEqual({ profiles: [person] });
  });
  it("refuses a profile file from a newer version with a clear message", () => {
    const r = parseHubJson({ schema: "cvh.profile/2", profile: person }, "p");
    expect(r.profiles).toEqual([]);
    expect(r.error).toMatch(/newer version/);
  });
  it("flags an incomplete profile file", () => {
    expect(parseHubJson({ schema: "cvh.profile/1", profile: { id: "x" } }, "p").error).toMatch(/incomplete/);
  });
  it("reads back a team pack and drops invalid entries", () => {
    const pack = JSON.parse(JSON.stringify(teamPack(SAMPLE_RESPONSES.slice(0, 3), [], DEFAULT_SETTINGS)));
    pack.profiles.push({ id: "broken" });
    pack.metrics.push({ login: 5 });
    const r = parseHubJson(pack, "t");
    expect(r.profiles).toHaveLength(3);
    expect(r.metrics).toEqual([]);
    expect(r.settings).toEqual(DEFAULT_SETTINGS);
  });
  it("reads plain row arrays as profiles and skips rows without a known role or team", () => {
    const r = parseHubJson([{ role: "Developer", team: "A", u1: "daily" }, { role: "Wizard", team: "B" }], "row");
    expect(r.profiles).toHaveLength(1);
    expect(r.profiles[0]).toMatchObject({ id: "row-0", team: "A", department: "Unassigned", answers: { u1: "daily" } });
  });
});
