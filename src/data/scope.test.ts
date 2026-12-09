import { describe, expect, it } from "vitest";
import { SAMPLE_RESPONSES, type Response } from "@/data/assessment";
import type { Surface, ToolActivityDay } from "@/data/canonical";
import { activityForPack, ensureBaselines, phaseValues, teamByPerson, teamScopeId, teamScopes, type Scope } from "@/data/scope";
import { withUsage } from "@/data/with-usage";
import { DEFAULT_SETTINGS } from "@/data/assessment";

const person = (handle: string, team: string, id = handle): Response => ({ ...SAMPLE_RESPONSES[0], id, handle, team });
const days = (login: string, surface: Surface, n: number): ToolActivityDay[] => Array.from({ length: n }, (_, i) => ({
  person_key: login, tool: "github-copilot", date: `2026-11-${String(28 - i).padStart(2, "0")}`, surfaces: [surface], credits_used: null, vendor_phase: null,
}));

describe("Scope (ADR-0039)", () => {
  it("makes one team scope per team, with its members' handles", () => {
    const scopes = teamScopes([person("Kite", "Heron"), person("wren", "Heron"), person("lark", "Finch")], []);
    expect(scopes.map((s) => [s.id, s.kind, s.members])).toEqual([["team:finch", "team", ["lark"]], ["team:heron", "team", ["kite", "wren"]]]);
  });
  it("keeps a baseline, and a team kept from a pack with no profile here", () => {
    const baseline = { start: "2026-10-01", end: "2026-10-28", setOn: "2026-10-29T00:00:00Z", values: { people: 5 } };
    const kept: Scope[] = [{ id: "team:heron", kind: "team", name: "Heron", members: [], repos: [], baseline }, { id: "team:owl", kind: "team", name: "Owl", members: ["x"], repos: [], baseline }];
    const scopes = teamScopes([person("kite", "Heron")], kept);
    expect(scopes.find((s) => s.id === "team:heron")).toMatchObject({ members: ["kite"], baseline });
    expect(scopes.find((s) => s.id === "team:owl")?.baseline).toEqual(baseline);
  });
  it("matches usage logins to teams like Files & data: ending and pairs", () => {
    const records = [person("kite", "Heron"), person("wren", "Finch")];
    const activity = [...days("kite_acme", "chat", 2), ...days("w-r-e-n", "chat", 2), ...days("nobody", "chat", 2)];
    const teams = teamByPerson(activity, records, "_acme", [{ login: "w-r-e-n", handle: "wren" }]);
    expect(Object.fromEntries(teams)).toEqual({ kite_acme: "team:heron", "w-r-e-n": "team:finch" });
  });
  it("finds the team of days named by work email (ADR-0045)", () => {
    const records = [{ ...person("kite", "Heron"), email: "kite@example.com" }, { ...SAMPLE_RESPONSES[0], id: "x", handle: undefined, email: "owl@example.com", team: "Finch" }];
    const activity = [...days("kite@example.com", "chat", 1), ...days("owl@example.com", "chat", 1)];
    expect(Object.fromEntries(teamByPerson(activity, records, "", []))).toEqual({ "kite@example.com": "team:heron", "owl@example.com": "team:finch" });
    expect(teamScopes(records, []).find((s) => s.name === "Finch")?.members).toEqual(["owl@example.com"]);
  });
});

describe("baseline (ADR-0038)", () => {
  const records = ["a", "b", "c", "d", "e"].map((h) => person(h, "Heron"));
  const activity = [...days("a", "completion", 3), ...days("b", "chat", 3), ...days("c", "ide_agent", 3), ...days("d", "cli", 3), ...days("e", "app", 3)];
  const teams = teamByPerson(activity, records, "", []);
  const now = new Date("2026-11-29T10:00:00Z");

  it("is set on the first load, from the 28 days ending on the latest day", () => {
    const { scopes, set } = ensureBaselines(teamScopes(records, []), activity, teams, 5, now);
    expect(set).toEqual(["Heron"]);
    expect(scopes[0].baseline).toEqual({
      start: "2026-11-01", end: "2026-11-28", setOn: "2026-11-29T10:00:00.000Z",
      values: { people: 5, phase_median: 2, phase_0: 0, phase_1: 2, phase_2: 1, phase_3: 1, phase_4: 1 },
    });
  });
  it("is never replaced by a later load", () => {
    const first = ensureBaselines(teamScopes(records, []), activity, teams, 5, now).scopes;
    const again = ensureBaselines(first, [...activity, ...days("a", "app", 3)], teams, 5, new Date("2026-12-30T00:00:00Z"));
    expect(again.set).toEqual([]);
    expect(again.scopes[0].baseline).toEqual(first[0].baseline);
  });
  it("takes the first 28 days when one load holds two months (decision 167)", () => {
    const shift = (d: ToolActivityDay, n: number) => ({ ...d, date: new Date(Date.parse(`${d.date}T00:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10) });
    const october = activity.map((d) => ({ ...shift(d, 30), surfaces: ["completion" as Surface] }));
    const { scopes } = ensureBaselines(teamScopes(records, []), [...october, ...activity], teams, 5, now);
    expect(scopes[0].baseline).toMatchObject({ start: "2026-10-27", end: "2026-11-23", values: { people: 5, phase_1: 5, phase_median: 1 } });
  });
  it("takes the latest 28 days when too few people are in the first ones", () => {
    const early = days("a", "completion", 3).map((d) => ({ ...d, date: d.date.replace("2026-11", "2026-10") }));
    const { scopes } = ensureBaselines(teamScopes(records, []), [...early, ...activity], teams, 5, now);
    expect(scopes[0].baseline).toMatchObject({ start: "2026-11-01", end: "2026-11-28", values: { people: 5 } });
  });
  it("waits while a team has fewer people with usage than the Circle's smallest team (ADR-0044)", () => {
    const res = ensureBaselines(teamScopes(records, []), activity.filter((d) => d.person_key !== "e"), teams, 5, now);
    expect(res.set).toEqual([]);
    expect(res.scopes[0].baseline).toBeUndefined();
    expect(ensureBaselines(teamScopes(records, []), activity.filter((d) => d.person_key !== "e"), teams, 3, now).set).toEqual(["Heron"]);
  });
  it("keeps null for no data, never 0, and an id per team", () => {
    expect(phaseValues([])).toMatchObject({ people: 0, phase_median: null });
    expect(teamScopeId(" Heron ")).toBe("team:heron");
  });
});

describe("what the team pack keeps of the usage days", () => {
  it("only people matched to a profile, and only the 28 days to the latest day", () => {
    const records = [person("kite", "Heron")];
    const old = { person_key: "kite", tool: "github-copilot", date: "2026-09-01", surfaces: ["chat" as const], credits_used: null, vendor_phase: null };
    const kept = activityForPack([...days("kite", "chat", 3), ...days("stranger", "chat", 3), old], records, "", []);
    expect(kept.map((d) => d.person_key)).toEqual(["kite", "kite", "kite"]);
    expect(activityForPack([], records, "", [])).toEqual([]);
  });
  it("stays small for a large export: 3,000 logins over 28 days keep only the Circle's people", () => {
    const records = ["a", "b", "c", "d", "e"].map((h) => person(h, "Heron"));
    const big = Array.from({ length: 3000 }, (_, i) => days(i < 5 ? "abcde"[i] : `login-${i}`, "chat", 28)).flat();
    const kept = activityForPack(big, records, "", []);
    expect(kept).toHaveLength(5 * 28);
    expect(JSON.stringify(kept).length).toBeLessThan(50_000);
  });
});

describe("withUsage: every load path sets baselines the same way", () => {
  const records = ["a", "b", "c", "d", "e"].map((h) => person(h, "Heron"));
  const base = { records, settings: DEFAULT_SETTINGS, handleLinks: [], activity: [] as ToolActivityDay[], scopes: [] as Scope[] };
  const activity = ["a", "b", "c", "d", "e"].flatMap((h) => days(h, "chat", 3));
  it("merges the days and sets a baseline once a team is big enough", () => {
    const { next, baselinesSet } = withUsage(base, activity);
    expect(next.activity).toHaveLength(15);
    expect(baselinesSet).toEqual(["Heron"]);
    expect(withUsage(next, activity).baselinesSet).toEqual([]);
  });
  it("follows the higher team size a member agreed to (decision 130)", () => {
    const agreed = records.map((r) => ({ ...r, sharedWith: { name: "Harbour", visibility: "team" as const, minTeam: 5 as const } }));
    const { baselinesSet } = withUsage({ ...base, records: agreed, settings: { ...DEFAULT_SETTINGS, minTeam: 1 } }, activity.filter((d) => d.person_key !== "e"));
    expect(baselinesSet).toEqual([]);
  });
});
