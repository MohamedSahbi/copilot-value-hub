// The numbers on the team lead's board, `/team` (step B2, ADR-0038, ADR-0043, ADR-0044, spec "Boards").
// Pure functions over the canonical rows: DEP-01 phase movement since the team's baseline, the ADO-01 funnel and
// ADO-03 "ready for a next step". Every number goes through the Circle's "Hide teams with fewer than N people":
// a team under N has no row of its own (it is in "Small teams combined"), and a count under N shows no number.
import type { HubSettings, Response } from "@/data/assessment";
import { GITHUB_COPILOT } from "@/data/adapters/github-copilot";
import type { Surface, ToolActivityDay } from "@/data/canonical";
import { combineSmallTeams, groupFloor, type TeamUnit } from "@/data/floors";
import type { HandleLink } from "@/data/matching";
import { githubCohortName, mappingFor } from "@/data/phase-mappings";
import { inWindow, medianPhase, minusDays, phaseCounts, phasesFor, reach, PHASES, WINDOW_DAYS, type Phase, type PersonPhase } from "@/data/phases";
import { countedRecords } from "@/data/roster";
import { dayRange, teamByPerson, teamScopeId, type Baseline, type Scope } from "@/data/scope";

/** ADO-03 looks back this far: the first 28 of these days are compared with the last 28. */
export const STALE_DAYS = 90;
/** ADO-03: a surface first used in the last this-many days is new. */
export const NEW_SURFACE_DAYS = 60;

/** A count, and whether it may show: `ok` is false when it covers fewer people than the Circle's N. */
export type Guarded = { n: number; ok: true } | { n: number; ok: false };

export interface TeamBoardInput {
  records: readonly Response[];
  activity: readonly ToolActivityDay[];
  scopes: readonly Scope[];
  settings: Pick<HubSettings, "minTeam" | "minDepartment" | "handleSuffix" | "lead" | "members" | "countLead" | "circleTeam">;
  handleLinks: readonly HandleLink[];
}

export interface TeamChoice {
  /** The units the lead can pick, alphabetical, with "Small teams combined" last (AT-13). Empty when the Circle is under N. */
  units: TeamUnit[];
  /** The Circle's N. */
  floor: number;
  /** People with a profile in the Circle, small teams included. */
  people: number;
  /** The unit to open first: the Circle's own team when it has a row, else the first. */
  initial?: string;
  /** Teams under N, and teams that joined them, for the one line the board shows (ADR-0044). */
  small: number;
  joined: number;
}

/** The teams the board can show, from the loaded profiles, and the Circle's N. */
export function teamChoice(input: Pick<TeamBoardInput, "records" | "settings">): TeamChoice {
  const all = countedRecords([...input.records], input.settings).filter((r) => r.team.trim()).map((r) => ({ ...r, team: r.team.trim() }));
  const floor = groupFloor(input.settings, all);
  const c = combineSmallTeams(all, floor);
  const units = [...c.units].sort((a, b) => Number(a.combined) - Number(b.combined) || a.label.localeCompare(b.label));
  const own = input.settings.circleTeam.trim().toLowerCase();
  const mine = units.find((u) => u.teams.some((t) => t.toLowerCase() === own));
  return { units, floor, people: all.length, initial: (mine ?? units[0])?.key, small: c.small, joined: c.joined };
}

export interface PhaseRow { phase: Phase; baseline: number | null; now: number }

export interface Movement {
  /** The 28 days the numbers cover, ending on the latest loaded day. */
  windowStart: string;
  windowEnd: string;
  /** People in the team with Copilot use in those 28 days. */
  people: Guarded;
  rows: PhaseRow[];
  median: Phase | null;
  /** Null with no baseline yet. */
  baseline: (Baseline & { people: number; median: Phase | null }) | null;
  /** Teams in this row with no baseline yet, when the row has none. */
  missingBaseline: string[];
  /** People at Pair or higher (phase 2+), now and at the baseline. */
  pairUp: { now: number; baseline: number | null };
  /** The same people in GitHub's terms: GitHub's label on each person's latest day (`githubCohortName`). */
  github: { label: string; n: number }[];
  /** "GitHub phases, May 2026": the mapping the GitHub labels are compared with (AT-18). */
  mapping?: string;
  /** People whose GitHub label and our phase disagree. Our phase is kept. */
  mismatches: number;
}

export interface Funnel {
  /** People in the team: everyone with a profile in it. The base of every step. */
  members: number;
  /** Used Copilot on at least one day in the 28 days. */
  active: number;
  /** Phase 1 or higher: used a feature on 2 or more days. */
  engaged: number;
  /** Phase 3 or higher: hands work to agents. */
  delegating: number;
  /** "People with access who haven't started yet": members with no use in the 28 days. */
  notStarted: number;
  /** False when fewer than N people used Copilot: then only the head count shows (AT-02, PR #51 review). */
  ok: boolean;
}

export interface ReadyForNext {
  /** Engaged people whose phase hasn't risen in 90 days and who used no new surface in 60. */
  ready: number;
  engaged: number;
  ok: boolean;
}

export interface TeamBoard {
  unit: TeamUnit;
  floor: number;
  /** No GitHub Copilot usage is loaded: every usage tile says which file fills it. */
  noUsage: boolean;
  movement: Movement | null;
  funnel: Funnel | null;
  /** Null when there is less than 90 days of usage: the tile says how many days are loaded. */
  ready: ReadyForNext | null;
  /** Days of usage loaded, first to last day. */
  daysLoaded: number;
}

const guard = (n: number, floor: number): Guarded => (n >= floor ? { n, ok: true } : { n, ok: false });

function byPerson<T extends { person_key: string }>(rows: readonly T[]): Map<string, T[]> {
  const out = new Map<string, T[]>();
  for (const r of rows) {
    const g = out.get(r.person_key);
    if (g) g.push(r); else out.set(r.person_key, [r]);
  }
  return out;
}

/** Each person's phase for the 28 days ending on `end`: the highest in any tool (reach), with their GitHub label. */
function reachOf(activity: readonly ToolActivityDay[], end: string): Map<string, { phase: Phase; people: PersonPhase[] }> {
  const out = new Map<string, { phase: Phase; people: PersonPhase[] }>();
  for (const [k, ps] of byPerson(phasesFor(activity, end).people)) out.set(k, { phase: reach(ps)!.phase, people: ps });
  return out;
}

/** The baseline of a row: its team's, or for "Small teams combined" the sum of its teams' when every one has one. */
export function unitBaseline(unit: TeamUnit, scopes: readonly Scope[]): { baseline: Movement["baseline"]; missing: string[] } {
  const found = unit.teams.map((t) => ({ t, b: scopes.find((s) => s.id === teamScopeId(t))?.baseline }));
  const missing = found.filter((x) => !x.b).map((x) => x.t);
  if (missing.length) return { baseline: null, missing };
  const bs = found.map((x) => x.b!);
  const sum = (k: string) => bs.reduce<number | null>((s, b) => (s === null || typeof b.values[k] !== "number" ? null : s + (b.values[k] as number)), 0);
  const values: Record<string, number | null> = { people: sum("people") };
  for (const p of PHASES) values[`phase_${p}`] = sum(`phase_${p}`);
  // The median of the row comes from the counts, never from the teams' medians.
  const phases = PHASES.flatMap((p) => Array<Phase>(values[`phase_${p}`] ?? 0).fill(p));
  const start = bs.map((b) => b.start).sort()[0];
  const end = bs.map((b) => b.end).sort().at(-1)!;
  return { baseline: { start, end, setOn: bs.map((b) => b.setOn).sort()[0], values, people: values.people ?? 0, median: medianPhase(phases) ?? null }, missing: [] };
}

/** Everything the board shows for one row (a team, or the small teams combined). */
export function teamBoard(input: TeamBoardInput, unit: TeamUnit, floor: number): TeamBoard {
  const copilot = input.activity.filter((d) => d.tool === GITHUB_COPILOT);
  // Who is in this row: usage matched to a profile in one of its teams, as Files & data matches it.
  const teamOf = teamByPerson(copilot, [...input.records], input.settings.handleSuffix, [...input.handleLinks]);
  const ids = new Set(unit.teams.map(teamScopeId));
  const mine = copilot.filter((d) => ids.has(teamOf.get(d.person_key) ?? ""));
  // The row's own days: another team's later export (or the demo) never moves its window (PR #51 review).
  const { first, end } = dayRange(mine);
  if (!end) return { unit, floor, noUsage: true, movement: null, funnel: null, ready: null, daysLoaded: 0 };
  const daysLoaded = Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${first}T00:00:00Z`)) / 86_400_000) + 1;
  const now = reachOf(mine, end);

  // DEP-01: everyone with use in the 28 days, by reach; the baseline counted the same way (ADR-0038).
  const counts = phaseCounts([...now.values()].map((x) => x.phase));
  const { baseline, missing } = unitBaseline(unit, input.scopes);
  const rows = PHASES.map((p) => ({ phase: p, now: counts[p], baseline: baseline ? baseline.values[`phase_${p}`] ?? null : null }));
  const pairUpOf = (r: PhaseRow[], k: "now" | "baseline") => r.filter((x) => x.phase >= 2).reduce<number | null>((s, x) => (s === null || x[k] === null ? null : s + (x[k] as number)), 0);
  const github = new Map<string, number>();
  let mismatches = 0;
  for (const { people } of now.values()) {
    const gh = people.find((p) => p.tool === GITHUB_COPILOT);
    if (!gh) continue;
    if (gh.mismatch) mismatches += 1;
    const label = githubCohortName(gh.vendorPhase, true) ?? "No GitHub label in the export";
    github.set(label, (github.get(label) ?? 0) + 1);
  }
  const movement: Movement = {
    windowStart: minusDays(end, WINDOW_DAYS - 1),
    windowEnd: end,
    people: guard(now.size, floor),
    rows,
    median: medianPhase([...now.values()].map((x) => x.phase)) ?? null,
    baseline,
    missingBaseline: missing,
    pairUp: { now: pairUpOf(rows, "now") ?? 0, baseline: baseline ? pairUpOf(rows, "baseline") : null },
    github: [...github].map(([label, n]) => ({ label, n })).sort((a, b) => a.label.localeCompare(b.label)),
    mapping: mappingFor(GITHUB_COPILOT, end)?.label,
    mismatches,
  };

  // ADO-01: the base is everyone with a profile in the row. A person with two logins counts once at most.
  const members = unit.n;
  const recent = inWindow(mine, end);
  const active = Math.min(members, new Set(recent.map((d) => d.person_key)).size);
  const phasesNow = [...now.values()].map((x) => x.phase);
  const engaged = Math.min(active, phasesNow.filter((p) => p >= 1).length);
  const delegating = Math.min(engaged, phasesNow.filter((p) => p >= 3).length);
  const funnel: Funnel = { members, active, engaged, delegating, notStarted: members - active, ok: active >= floor };

  return { unit, floor, noUsage: false, movement, funnel, ready: readyForNext(mine, first, end, floor), daysLoaded };
}

/**
 * ADO-03, worded "ready for a next step": of the people engaged now (phase 1+), how many have a phase no higher than
 * in the first 28 of the last 90 days, and used no surface in the last 60 days that they hadn't used in the 30 before.
 * Needs 90 days of usage; null with less. Never per person on a team board.
 */
export function readyForNext(activity: readonly ToolActivityDay[], first: string, end: string, floor: number): ReadyForNext | null {
  const start = minusDays(end, STALE_DAYS - 1);
  if (!first || first > start) return null;
  const thenEnd = minusDays(end, STALE_DAYS - WINDOW_DAYS);
  const now = reachOf(activity, end);
  const then = reachOf(activity, thenEnd);
  const split = minusDays(end, NEW_SURFACE_DAYS);
  const used = (days: readonly ToolActivityDay[]) => new Set<Surface>(days.flatMap((d) => d.surfaces.filter((s) => s !== "other")));
  const days = byPerson(activity.filter((d) => d.date >= start && d.date <= end));
  let engaged = 0;
  let ready = 0;
  for (const [k, { phase }] of now) {
    if (phase < 1) continue;
    engaged += 1;
    const mine = days.get(k) ?? [];
    const before = used(mine.filter((d) => d.date <= split));
    const newSurface = [...used(mine.filter((d) => d.date > split))].some((s) => !before.has(s));
    if (phase <= (then.get(k)?.phase ?? 0) && !newSurface) ready += 1;
  }
  return { ready, engaged, ok: engaged >= floor };
}

/** "3 of 8" with the share, rounded, for a tile. */
export function share(n: number, of: number): string {
  return of > 0 ? `${n} of ${of} (${Math.round((n / of) * 100)}%)` : `${n} of ${of}`;
}
