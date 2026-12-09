import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, SAMPLE_RESPONSES, type HubSettings, type Response } from "@/data/assessment";
import type { Surface, ToolActivityDay } from "@/data/canonical";
import { EMPTY_COSTS } from "@/data/costs";
import { parseHubJson, parseNdjson } from "@/data/files";
import { readUsageLines } from "@/data/read-usage";
import { withUsage } from "@/data/with-usage";
import { addDemo, DEMO_ACTIVITY, hasDemo, removeDemo } from "@/data/demo";
import { cardsFor, PLAYBOOK, redSignals } from "@/data/playbook";
import type { Scope } from "@/data/scope";
import { readyForNext, share, teamBoard, teamChoice, unitBaseline, type TeamBoardInput } from "@/data/team-board";

const person = (handle: string, team: string): Response => ({ ...SAMPLE_RESPONSES[0], id: handle, handle, team });
/** `n` days of one surface, ending on `end` and going back one day at a time. */
const days = (login: string, surfaces: Surface[], n: number, end = "2026-11-28", vendor: string | null = null): ToolActivityDay[] =>
  Array.from({ length: n }, (_, i) => ({
    person_key: login, tool: "github-copilot", surfaces, credits_used: null, vendor_phase: vendor,
    date: new Date(Date.parse(`${end}T00:00:00Z`) - i * 86_400_000).toISOString().slice(0, 10),
  }));
const input = (records: Response[], activity: ToolActivityDay[], over: Partial<HubSettings> = {}, scopes: Scope[] = []): TeamBoardInput =>
  ({ records, activity, scopes, settings: { ...DEFAULT_SETTINGS, ...over }, handleLinks: [] });

const heron = ["a", "b", "c", "d", "e", "f"].map((h) => person(h, "Heron"));
const usage = [
  ...days("a", ["completion"], 3, undefined, "Phase 1"), ...days("b", ["chat"], 3, undefined, "No Cohort"), ...days("c", ["ide_agent"], 3, undefined, "Phase 1"),
  ...days("d", ["cli"], 3, undefined, "Phase 1"), ...days("e", ["app"], 3, undefined, "Phase 3"),
];

describe("teamChoice: which teams the board can show (ADR-0044)", () => {
  it("lists teams alphabetically with the small teams combined last (AT-13), and opens on the Circle's team", () => {
    const records = [...["z1", "z2", "z3", "z4", "z5"].map((h) => person(h, "Zeta")), ...["a1", "a2", "a3", "a4", "a5"].map((h) => person(h, "Alpha")), person("m1", "Mid"), person("m2", "Mid"), person("k1", "Kite"), person("k2", "Kite"), person("k3", "Kite")];
    const c = teamChoice(input(records, [], { circleTeam: "zeta" }));
    expect(c.units.map((u) => u.label)).toEqual(["Alpha", "Zeta", "Small teams combined (2 teams, 5 people)"]);
    expect(c.initial).toBe("team:Zeta");
    expect(c.small).toBe(2);
  });
  it("has no team at all while the whole Circle is under N", () => {
    expect(teamChoice(input(heron.slice(0, 4), [])).units).toEqual([]);
  });
});

describe("teamBoard (step B2)", () => {
  const c = teamChoice(input(heron, usage));
  const b = teamBoard(input(heron, usage), c.units[0], c.floor);

  it("DEP-01: counts people by phase, with a median and never a mean (AT-17)", () => {
    expect(b.movement?.rows.map((r) => r.now)).toEqual([0, 2, 1, 1, 1]);
    expect(b.movement?.median).toBe(2);
    expect(b.movement?.people).toEqual({ n: 5, ok: true });
    expect(b.movement?.baseline).toBeNull();
    expect(b.movement?.missingBaseline).toEqual(["Heron"]);
  });
  it("DEP-01 in GitHub's terms: the newest names, the mapping version (AT-18) and the mismatches", () => {
    expect(b.movement?.github).toEqual([{ label: "Chat-first users", n: 1 }, { label: "Phase 1 · Code-first", n: 3 }, { label: "Phase 3 · Multi-agent", n: 1 }]);
    expect(b.movement?.mapping).toMatch(/^GitHub phases/);
    // `d` uses Copilot CLI (Delegate, 3) while the export says Phase 1: counted, our phase kept (AT-14).
    expect(b.movement?.mismatches).toBe(1);
  });
  it("ADO-01: the funnel's base is everyone in the team, and the first step names who hasn't started", () => {
    expect(b.funnel).toEqual({ members: 6, active: 5, engaged: 5, delegating: 2, notStarted: 1, ok: true });
  });
  it("hides a count under N (AT-02), and shows it when the Circle lowers N", () => {
    const four = usage.filter((d) => d.person_key !== "e");
    const hidden = teamBoard(input(heron, four), c.units[0], 5);
    expect(hidden.movement?.people).toEqual({ n: 4, ok: false });
    const low = teamChoice(input(heron, four, { minTeam: 1, minDepartment: 1 }));
    expect(teamBoard(input(heron, four, { minTeam: 1 }), low.units[0], low.floor).movement?.people).toEqual({ n: 4, ok: true });
  });
  it("compares with the team's baseline", () => {
    const baseline = { start: "2026-10-01", end: "2026-10-28", setOn: "2026-10-29T00:00:00Z", values: { people: 5, phase_median: 1, phase_0: 0, phase_1: 4, phase_2: 1, phase_3: 0, phase_4: 0 } };
    const scopes: Scope[] = [{ id: "team:heron", kind: "team", name: "Heron", members: [], repos: [], baseline }];
    const m = teamBoard(input(heron, usage, {}, scopes), c.units[0], c.floor).movement!;
    expect(m.rows.map((r) => r.baseline)).toEqual([0, 4, 1, 0, 0]);
    expect(m.baseline?.median).toBe(1);
    expect(m.pairUp).toEqual({ now: 3, baseline: 1 });
  });
  it("says no usage is loaded instead of showing zeros", () => {
    const none = teamBoard(input(heron, []), c.units[0], c.floor);
    expect(none).toMatchObject({ noUsage: true, movement: null, funnel: null, ready: null });
  });
});

describe("unitBaseline: Small teams combined", () => {
  const b = (people: number, p1: number, p3: number) => ({ start: "2026-10-01", end: "2026-10-28", setOn: "x", values: { people, phase_0: 0, phase_1: p1, phase_2: 0, phase_3: p3, phase_4: 0 } });
  const unit = { key: "combined", label: "Small teams combined (2 teams, 5 people)", teams: ["Kite", "Mid"], n: 5, combined: true };
  it("adds the teams' baselines and takes the median from the counts", () => {
    const scopes: Scope[] = [{ id: "team:kite", kind: "team", name: "Kite", members: [], repos: [], baseline: b(3, 1, 2) }, { id: "team:mid", kind: "team", name: "Mid", members: [], repos: [], baseline: b(2, 2, 0) }];
    const res = unitBaseline(unit, scopes);
    expect(res.baseline?.values).toMatchObject({ people: 5, phase_1: 3, phase_3: 2 });
    expect(res.baseline?.median).toBe(1);
  });
  it("has none while one of its teams has none", () => {
    expect(unitBaseline(unit, [{ id: "team:kite", kind: "team", name: "Kite", members: [], repos: [], baseline: b(3, 1, 2) }])).toEqual({ baseline: null, missing: ["Mid"] });
  });
});

describe("ADO-03 ready for a next step", () => {
  const early = (login: string, s: Surface[]) => days(login, s, 10, "2026-09-10");
  const late = (login: string, s: Surface[]) => days(login, s, 10, "2026-11-28");
  it("counts engaged people whose phase didn't rise and who started no new surface", () => {
    const act = [...early("a", ["completion"]), ...late("a", ["completion"]), ...early("b", ["completion"]), ...late("b", ["ide_agent"]), ...late("c", ["chat"])];
    // a: Assist then Assist, nothing new: ready. b: Assist to Pair: moved. c: new to chat: started something new.
    expect(readyForNext(act, "2026-08-31", "2026-11-28", 1)).toEqual({ ready: 1, engaged: 3, ok: true });
    expect(readyForNext(act, "2026-08-31", "2026-11-28", 5)?.ok).toBe(false);
  });
  it("needs 90 days of usage", () => {
    expect(readyForNext(late("a", ["completion"]), "2026-11-19", "2026-11-28", 1)).toBeNull();
  });
});

describe("playbook cards (D-06: in the repo, like tips)", () => {
  it("every card has a source and a checked date, and every signal a card", () => {
    for (const c of PLAYBOOK) {
      expect(c.steps.length).toBeGreaterThan(0);
      expect(c.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      if ("url" in c.source) expect(c.source.url).toMatch(/^https:\/\/docs\.github\.com\//);
    }
    expect(new Set(PLAYBOOK.map((c) => c.signal)).size).toBe(5);
  });
  it("shows a card only on a red signal", () => {
    const c = teamChoice(input(heron, usage));
    const b = teamBoard(input(heron, usage), c.units[0], c.floor);
    // 1 of 6 hasn't started (under 1 in 5), 2 of 5 at Assist (under half), 2 delegating, no baseline, no 90 days.
    expect(redSignals(b)).toEqual([]);
    const assistOnly = usage.map((d) => ({ ...d, surfaces: ["completion" as Surface] }));
    const red = redSignals(teamBoard(input(heron, assistOnly), c.units[0], c.floor));
    expect(red).toEqual(["mostly-assist", "no-delegation"]);
    expect(cardsFor(red).map((x) => x.id)).toEqual(["pair-on-agent-edits", "turn-on-agents"]);
  });
  it("never shows a card or a funnel count from a count under N (AT-02, PR #51 review)", () => {
    const few = usage.filter((d) => d.person_key === "a").map((d) => ({ ...d, surfaces: ["completion" as Surface] }));
    const c = teamChoice(input(heron, few));
    const b = teamBoard(input(heron, few), c.units[0], c.floor);
    expect(b.funnel?.ok).toBe(false);
    expect(redSignals(b)).toEqual([]);
  });
});

describe("the demo fills the team board", () => {
  const empty = { records: [] as Response[], metrics: [], costs: EMPTY_COSTS, activity: [] as ToolActivityDay[], scopes: [] as Scope[], settings: DEFAULT_SETTINGS, handleLinks: [] };
  const demo = addDemo(empty);
  it("adds 90 days and more of usage, and a baseline for each team of 5 or more", () => {
    expect(demo.activity).toHaveLength(DEMO_ACTIVITY.length);
    expect(demo.scopes.filter((s) => s.baseline).map((s) => s.name)).toEqual(["Cloud Automation", "Customer Portal", "Fleet Insights"]);
    expect(demo.scopes.find((s) => s.name === "Cloud Automation")?.baseline).toMatchObject({ start: "2026-08-27", end: "2026-09-23" });
  });
  it("shows movement, a ready share and the red signals for Fleet Insights", () => {
    const c = teamChoice(demo);
    const unit = c.units.find((u) => u.label === "Fleet Insights")!;
    const b = teamBoard(demo, unit, c.floor);
    expect(b.movement?.pairUp).toEqual({ now: 2, baseline: 0 });
    expect(b.ready).not.toBeNull();
    expect(redSignals(b)).toEqual(["mostly-assist", "no-delegation"]);
  });
  it("leaves no usage and no demo team behind", () => {
    const left = removeDemo(demo);
    expect(left.activity).toEqual([]);
    expect(left.scopes).toEqual([]);
    expect(hasDemo(left)).toBe(false);
    expect(hasDemo({ ...empty, activity: [...DEMO_ACTIVITY] })).toBe(true);
  });
});

describe("share", () => {
  it("says the count, the base and the rounded percentage", () => {
    expect(share(2, 3)).toBe("2 of 3 (67%)");
    expect(share(0, 0)).toBe("0 of 0");
  });
});

describe("test-data/team-board reads as its README says", () => {
  const dir = new URL("../../test-data/team-board/", import.meta.url);
  const read = (f: string) => readUsageLines(parseNdjson(readFileSync(new URL(f, dir), "utf8")).lines, {}).activity;
  const pack = parseHubJson(JSON.parse(readFileSync(new URL("../../test-data/adapter-layer/team-pack-osprey-profiles.json", import.meta.url), "utf8")) as unknown, "t");
  const records = pack.profiles;
  const load = (files: string[]) => {
    let cur = { records, settings: DEFAULT_SETTINGS, handleLinks: [], activity: [] as ToolActivityDay[], scopes: [] as Scope[] };
    for (const f of files) cur = withUsage(cur, read(f)).next;
    return cur;
  };
  it("both files: baseline from late August, movement, and one card", () => {
    const s = load(["usage-osprey-september.ndjson", "usage-osprey-october-november.ndjson"]);
    const c = teamChoice(s);
    const b = teamBoard(s, c.units[0], c.floor);
    expect(b.movement?.baseline).toMatchObject({ start: "2026-08-28", end: "2026-09-24", median: 1 });
    expect(b.movement?.rows.map((r) => [r.baseline, r.now])).toEqual([[0, 0], [3, 2], [1, 1], [0, 1], [1, 1]]);
    expect(b.movement?.median).toBe(2);
    expect(b.funnel).toEqual({ members: 5, active: 5, engaged: 5, delegating: 2, notStarted: 0, ok: true });
    expect(b.ready).toEqual({ ready: 3, engaged: 5, ok: true });
    expect(redSignals(b)).toEqual(["ready-for-next"]);
  });
  it("only October and November: the baseline is their first 28 days, and 90 days are missing", () => {
    const s = load(["usage-osprey-october-november.ndjson"]);
    const c = teamChoice(s);
    const b = teamBoard(s, c.units[0], c.floor);
    expect(b.movement?.baseline).toMatchObject({ start: "2026-09-29", end: "2026-10-26" });
    expect(b.ready).toBeNull();
    expect(b.daysLoaded).toBe(60);
  });
});

describe("a team's window is its own (PR #51 review round 1)", () => {
  // A lead's own team, Assist in October and Pair in November, loaded while the demo (to 27 Nov) is on.
  const own = ["a", "b", "c", "d", "e"].map((h) => person(h, "Heron"));
  const oct = ["a", "b", "c", "d", "e"].flatMap((h) => days(h, ["completion"], 28, "2026-10-28"));
  const nov = ["a", "b", "c", "d", "e"].flatMap((h) => days(h, ["ide_agent"], 28, "2026-11-29"));
  const empty = { records: [] as Response[], metrics: [], costs: EMPTY_COSTS, activity: [] as ToolActivityDay[], scopes: [] as Scope[], settings: DEFAULT_SETTINGS, handleLinks: [] };
  const demo = addDemo(empty);
  const loaded = withUsage({ ...demo, records: [...demo.records, ...own] }, [...oct, ...nov]).next;
  it("sets the baseline from the team's own first 28 days, not the demo's", () => {
    expect(loaded.scopes.find((s) => s.id === "team:heron")?.baseline).toMatchObject({ start: "2026-10-01", end: "2026-10-28", values: { phase_1: 5 } });
  });
  it("needs 90 days of the team's own usage before Ready shows", () => {
    const c = teamChoice(loaded);
    const b = teamBoard(loaded, c.units.find((u) => u.label === "Heron")!, c.floor);
    expect(b.movement?.windowEnd).toBe("2026-11-29");
    expect(b.ready).toBeNull();
    expect(b.daysLoaded).toBe(60);
  });
  it("a team with none of its people in the export has no usage of its own", () => {
    const c = teamChoice({ ...demo, records: [...demo.records, ...own] });
    expect(teamBoard({ ...demo, records: [...demo.records, ...own] }, c.units.find((u) => u.label === "Heron")!, c.floor).noUsage).toBe(true);
  });
});

describe("no-movement compares windows that don't overlap (PR #51 review round 3)", () => {
  it("is not red while the baseline and now share days", () => {
    const flat = usage.map((d) => ({ ...d, surfaces: ["ide_agent" as Surface] }));
    const baseline = { start: "2026-10-25", end: "2026-11-21", setOn: "x", values: { people: 5, phase_median: 2, phase_0: 0, phase_1: 0, phase_2: 5, phase_3: 0, phase_4: 0 } };
    const scopes: Scope[] = [{ id: "team:heron", kind: "team", name: "Heron", members: [], repos: [], baseline }];
    const c = teamChoice(input(heron, flat));
    expect(redSignals(teamBoard(input(heron, flat, {}, scopes), c.units[0], c.floor))).not.toContain("no-movement");
    const older = [{ ...scopes[0], baseline: { ...baseline, start: "2026-09-01", end: "2026-09-28" } }];
    expect(redSignals(teamBoard(input(heron, flat, {}, older), c.units[0], c.floor))).toContain("no-movement");
  });
});
