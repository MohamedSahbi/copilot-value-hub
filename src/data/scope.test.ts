import { describe, expect, it } from "vitest";
import { SAMPLE_RESPONSES, type Response } from "@/data/assessment";
import type { Surface, ToolActivityDay } from "@/data/canonical";
import { ensureBaselines, phaseValues, teamByPerson, teamScopeId, teamScopes, type Scope } from "@/data/scope";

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
