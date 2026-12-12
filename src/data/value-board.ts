// The numbers on the VP board, `/value` (step B3a, spec "Boards" and "Cost view", decisions 201–204).
// Pure functions over the canonical rows. Output and quality come from the delivery file, so a company on Azure DevOps,
// GitHub or another host is measured the same way (decision 203). Every number follows the Circle's "Hide teams with
// fewer than N people" and the 20-merged-PR rule (spec section 8, rule 1). Usage is never shown as a target.
import type { HubSettings, Response } from "@/data/assessment";
import { GITHUB_COPILOT } from "@/data/adapters/github-copilot";
import type { DeliveryRecord, ToolActivityDay } from "@/data/canonical";
import { bandOf, type Costs } from "@/data/costs";
import { DELIVERY_WEEKS, MIN_MERGED_PRS, median, teamRows } from "@/data/delivery";
import { combineSmallTeams, groupFloor, type TeamUnit } from "@/data/floors";
import type { HandleLink } from "@/data/matching";
import { countedRecords } from "@/data/roster";
import { teamByPerson, teamScopeId, type Scope } from "@/data/scope";
import { teamBoard, type Movement } from "@/data/team-board";
import { PHASES, WINDOW_DAYS, medianPhase, minusDays, phaseCounts, phasesFor, reach, type PersonPhase } from "@/data/phases";
import type { UserMetric } from "@/data/usage";
import { WEEKS_PER_MONTH, hoursSaved, type Range } from "@/data/value";
import { latestPerPerson, teamValues } from "@/data/value-chain";

export type ValueShown<T> = { ok: true; value: T } | { ok: false; reason: "no-data" | "too-few-prs" | "too-few-people" | "no-usage" };

/** Four weeks of delivery rows: the first Monday and the last day (Sunday of the last week). */
export interface Weeks { from: string; to: string }

export interface Output {
  /** Merged pull requests in the 4 weeks. */
  prs: number;
  /** People who used Copilot in those 4 weeks, in the teams the file covers. */
  people: number;
  /** OUT-01: merged pull requests per person a week. */
  perPerson: number;
  /** OUT-04: the median of the weekly PR size medians, in lines changed. Null when the file has no sizes. */
  size: number | null;
}

/** A number now and at the start, each shown only when it passes the same rules. */
export interface Change<T> { now: ValueShown<T>; start: T | null }

export interface Delivered {
  /** The latest 4 weeks, and the first 4 weeks loaded (null while fewer than 8 weeks are loaded). */
  now: Weeks;
  start: Weeks | null;
  /** Teams in the delivery file that count. */
  teams: number;
  /** True when people are matched to the file's teams through their profiles; false counts everyone in the usage export. */
  byTeam: boolean;
  output: Change<Output>;
  /** OC-01 in hours: the median of the weekly lead time medians. */
  leadTime: Change<number>;
  /** OC-02: failed deployments ÷ deployments (weighted by deployments when the file gives them). */
  failures: Change<number>;
}

export interface TimeSaved { low: number; mid: number; high: number; answered: number; of: number }

export interface CostLine {
  currency: string;
  /** INV-01: the month's cost of the teams that count. */
  total: number;
  /** The part of `total` from seats and AI credits: typed, so always Solid (decision 228). */
  seatsAndCredits: number;
  /** The part of `total` from training and practice hours × each team's hourly cost: Estimated when a team uses a band. */
  trainingAndPractice: number;
  teams: string[];
  /** Teams with costs typed that can't count yet, and why. */
  left: { team: string; why: string }[];
  /** Break-even hours per person a week: total ÷ Σ(people who answered × 4.33 × hourly cost). */
  breakEven: number;
  /** People (in the counted teams) who say they save at least that. */
  above: number;
  answered: number;
  /** INV-03: the month's cost ÷ merged pull requests in a month (the 4 weeks scaled to 4.33). Null under 20 PRs or with no file. */
  perPr: number | null;
  /** The month's value of the hours people say they save, before the share: low, expected, high. */
  value: Range;
  /** ROI range with the share of saved time that becomes delivered work. Null until the share is set (decision 119). */
  roi: Range | null;
  /** Counted teams whose hourly cost came from a developer cost band, not typed (B3c): the numbers are Estimated. */
  estimated: { team: string; band: number }[];
}

export interface ValueBoardInput {
  records: readonly Response[];
  activity: readonly ToolActivityDay[];
  delivery: readonly DeliveryRecord[];
  scopes: readonly Scope[];
  metrics: readonly UserMetric[];
  costs: Costs;
  handleLinks: readonly HandleLink[];
  settings: HubSettings;
}

export interface ValueBoard {
  floor: number;
  /** Null without a delivery file. */
  delivered: Delivered | null;
  /** DEP-01 for everyone in the Circle; null without usage or profiles. */
  movement: Movement | null;
  people: number;
  timeSaved: ValueShown<TimeSaved>;
  /** Null while "Costs per team" is off (ADR-0040) or no team has costs typed. */
  cost: CostLine | null;
}

const DAY = 86_400_000;
const plusDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);

/** The latest 4 weeks of the rows, and the first 4 when they don't overlap. */
export function deliveryWeeks(rows: readonly Pick<DeliveryRecord, "week_start">[]): { now: Weeks; start: Weeks | null } | null {
  if (!rows.length) return null;
  const weeks = [...new Set(rows.map((r) => r.week_start))].sort();
  const last = weeks.at(-1)!;
  const nowFrom = plusDays(last, -(DELIVERY_WEEKS - 1) * 7);
  const first = weeks[0];
  const startTo = plusDays(first, DELIVERY_WEEKS * 7 - 1);
  return { now: { from: nowFrom, to: plusDays(last, 6) }, start: startTo < nowFrom ? { from: first, to: startTo } : null };
}

const inWeeks = (rows: readonly DeliveryRecord[], w: Weeks) => rows.filter((r) => r.week_start >= w.from && r.week_start <= w.to);
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const values = (rows: readonly DeliveryRecord[], k: keyof DeliveryRecord) => rows.flatMap((r) => (typeof r[k] === "number" ? [r[k] as number] : []));

/**
 * OUT-01, OC-01 and OC-02 for one 4-week window. Every number needs N people behind it (ADR-0044, PR #64 review):
 * OUT-01 the people who used Copilot then; OC-01 and OC-02 the people in the file's teams (their profiles, or the
 * people who used Copilot when that is more). With neither loaded the board can't tell, so nothing shows.
 */
function windowNumbers(rows: readonly DeliveryRecord[], people: number, members: number, floor: number) {
  const counts = values(rows, "prs_merged");
  const prs = counts.length ? sum(counts) : null;
  const fewPrs = prs === null || prs < MIN_MERGED_PRS;
  const behind = (n: number): ValueShown<never> | null => (n >= floor ? null : { ok: false, reason: n ? "too-few-people" : "no-usage" });
  const guard = <T>(have: boolean, v: () => T, active = false): ValueShown<T> =>
    !have ? { ok: false, reason: "no-data" } : fewPrs ? { ok: false, reason: "too-few-prs" } : behind(active ? people : Math.max(people, members)) ?? { ok: true, value: v() };
  const output = guard<Output>(prs !== null, () => ({ prs: prs!, people, perPerson: prs! / people / DELIVERY_WEEKS, size: median(values(rows, "pr_size_median")) }), true);
  const leads = values(rows, "lead_time_hours_median");
  const leadTime = guard(leads.length > 0, () => median(leads)!);
  // Weighted by deployments when every row with a rate gives them, so a quiet week doesn't count as much as a busy one.
  const rated = rows.filter((r) => r.change_failure_rate !== null);
  const weighted = rated.length > 0 && rated.every((r) => (r.deploys ?? 0) > 0);
  const failures = guard(rated.length > 0, () => (weighted
    ? sum(rated.map((r) => r.change_failure_rate! * r.deploys!)) / sum(rated.map((r) => r.deploys!))
    : median(rated.map((r) => r.change_failure_rate!))!));
  return { output, leadTime, failures };
}

/** People with Copilot use between `from` and `to`, in the teams counted (or everyone when no one matches a team). */
function activePeople(days: readonly ToolActivityDay[], w: Weeks, inTeams: ((key: string) => boolean) | null): number {
  const keys = new Set(days.filter((d) => d.date >= w.from && d.date <= w.to).map((d) => d.person_key));
  return inTeams ? [...keys].filter(inTeams).length : keys.size;
}

/** OUT-01 with OUT-04, OC-01 and OC-02 from the delivery file, now and at the start. */
export function delivered(input: Pick<ValueBoardInput, "delivery" | "activity" | "records" | "handleLinks" | "settings">, floor: number): Delivered | null {
  const rows = teamRows(input.delivery);
  const w = deliveryWeeks(rows);
  if (!w) return null;
  const copilot = input.activity.filter((d) => d.tool === GITHUB_COPILOT);
  const fileTeams = new Set(rows.map((r) => teamScopeId(r.team_key)));
  // People count for a team in the file when their profile says so; with no such match, everyone in the export counts.
  const teamOf = teamByPerson(copilot, [...input.records], input.settings.handleSuffix, [...input.handleLinks]);
  const byTeam = [...teamOf.values()].some((t) => fileTeams.has(t));
  const inTeams = byTeam ? (k: string) => fileTeams.has(teamOf.get(k) ?? "") : null;
  // People with a profile in the file's teams: how many each team-level number covers.
  const members = latestPerPerson([...input.records]).filter((r) => fileTeams.has(teamScopeId(r.team))).length;
  const now = windowNumbers(inWeeks(rows, w.now), activePeople(copilot, w.now, inTeams), members, floor);
  let start: ReturnType<typeof windowNumbers> | null = null;
  if (w.start) start = windowNumbers(inWeeks(rows, w.start), activePeople(copilot, w.start, inTeams), members, floor);
  const val = <T>(s: ValueShown<T> | undefined) => (s?.ok ? s.value : null);
  return {
    now: w.now, start: w.start, teams: fileTeams.size, byTeam,
    output: { now: now.output, start: val(start?.output) },
    leadTime: { now: now.leadTime, start: val(start?.leadTime) },
    failures: { now: now.failures, start: val(start?.failures) },
  };
}

/** EXP-01: the median of each person's low, expected and high hours saved a week, from their latest profile. */
export function timeSaved(records: readonly Response[], floor: number): ValueShown<TimeSaved> {
  const people = latestPerPerson([...records]);
  const hours = people.map(hoursSaved).filter((h): h is Range => h !== null);
  if (!hours.length) return { ok: false, reason: "no-data" };
  if (hours.length < floor) return { ok: false, reason: "too-few-people" };
  const m = (i: 0 | 1 | 2) => median(hours.map((h) => h[i]))!;
  return { ok: true, value: { low: m(0), mid: m(1), high: m(2), answered: hours.length, of: people.length } };
}

/** The cost line: only with "Costs per team" on, and only for teams at or above N with costs and answers (ADR-0040). */
export function costLine(input: ValueBoardInput, records: Response[], delivery: readonly DeliveryRecord[]): CostLine | null {
  if (!input.settings.costs) return null;
  const { rows, floor } = teamValues(records, [...input.metrics], input.costs, input.settings);
  const typed = rows.filter((r) => Object.keys(r.costs).length > 0);
  if (!typed.length) return null;
  const counted = typed.filter((r) => r.cost && r.roi);
  const left = typed.filter((r) => !(r.cost && r.roi)).map((r) => ({
    team: r.team,
    why: !r.cost ? `missing ${r.missing.join(", ")}` : r.held.roi ? `fewer than ${floor} people answered how much time they save` : "no one answered how much time they save",
  }));
  if (!counted.length) return { currency: input.costs.currency, total: 0, seatsAndCredits: 0, trainingAndPractice: 0, teams: [], left, breakEven: 0, above: 0, answered: 0, perPr: null, value: [0, 0, 0], roi: null, estimated: [] };
  const total = sum(counted.map((r) => r.cost!.total));
  const hoursCost = sum(counted.map((r) => r.roi!.people * WEEKS_PER_MONTH * r.costs.hourlyCost!));
  const breakEven = total / hoursCost;
  const people = latestPerPerson(records).filter((p) => counted.some((r) => r.team === p.team));
  const hours = people.map(hoursSaved).filter((h): h is Range => h !== null);
  const value = [0, 1, 2].map((i) => sum(counted.map((r) => r.roi!.value[i]))) as unknown as Range;
  const share = input.costs.share;
  const roi = share !== undefined && share > 0 ? (value.map((v) => (v * share - total) / total) as unknown as Range) : null;
  // INV-03: the same teams' merged PRs in the latest 4 weeks, as a month.
  const mine = teamRows(delivery, counted.map((r) => r.team));
  const w = deliveryWeeks(mine);
  const prs = w ? sum(values(inWeeks(mine, w.now), "prs_merged")) : 0;
  const perPr = prs >= MIN_MERGED_PRS ? total / ((prs * WEEKS_PER_MONTH) / DELIVERY_WEEKS) : null;
  return {
    currency: input.costs.currency, total, teams: counted.map((r) => r.team), left, breakEven,
    seatsAndCredits: sum(counted.map((r) => r.cost!.licence + r.cost!.credits)),
    trainingAndPractice: sum(counted.map((r) => r.cost!.training + r.cost!.practice)),
    above: hours.filter((h) => h[1] >= breakEven).length, answered: hours.length, perPr, value, roi,
    estimated: counted.flatMap((r) => { const band = bandOf(r.costs); return band === undefined ? [] : [{ team: r.team, band }]; }),
  };
}

/**
 * DEP-01 for every team needs a baseline. When some team has none of its own yet (a small team never gets one), the
 * Circle's baseline is its first 28 days of usage loaded, counted the same way, when at least N people used Copilot
 * then and those days end before the current 28 begin.
 */
function withFirstDays(m: Movement | null, input: Pick<ValueBoardInput, "activity" | "records" | "handleLinks" | "settings">, teams: readonly string[], floor: number): Movement | null {
  if (!m || m.baseline) return m;
  const copilot = input.activity.filter((d) => d.tool === GITHUB_COPILOT);
  const teamOf = teamByPerson(copilot, [...input.records], input.settings.handleSuffix, [...input.handleLinks]);
  const ids = new Set(teams.map(teamScopeId));
  const mine = copilot.filter((d) => ids.has(teamOf.get(d.person_key) ?? ""));
  const first = mine.map((d) => d.date).sort()[0];
  if (!first) return m;
  const end = minusDays(first, -(WINDOW_DAYS - 1));
  if (end >= m.windowStart) return m;
  const byPerson = new Map<string, PersonPhase[]>();
  for (const p of phasesFor(mine, end).people) byPerson.set(p.person_key, [...(byPerson.get(p.person_key) ?? []), p]);
  const phases = [...byPerson.values()].map((ps) => reach(ps)!.phase);
  if (phases.length < floor) return m;
  const counts = phaseCounts(phases);
  const values: Record<string, number | null> = { people: phases.length };
  for (const p of PHASES) values[`phase_${p}`] = counts[p];
  const rows = m.rows.map((r) => ({ ...r, baseline: counts[r.phase] }));
  return {
    ...m, rows, missingBaseline: [],
    baseline: { start: first, end, setOn: "", values, people: phases.length, median: medianPhase(phases) ?? null },
    pairUp: { now: m.pairUp.now, baseline: rows.filter((r) => r.phase >= 2).reduce((s, r) => s + (r.baseline ?? 0), 0) },
  };
}

/** Everything `/value` shows, for the whole Circle or for the teams in `only`. */
export function valueBoard(input: ValueBoardInput, only?: readonly string[]): ValueBoard {
  // With `only`, one row of the team picker: its people and its delivery rows, so a lead sees their own team (B5b).
  const keep = only && new Set(only.map((t) => t.trim().toLowerCase()));
  const records = countedRecords([...input.records], input.settings).filter((r) => r.team.trim() && (!keep || keep.has(r.team.trim().toLowerCase())));
  if (only) input = { ...input, delivery: teamRows(input.delivery, only) };
  const floor = groupFloor(input.settings, records);
  // DEP-01 for everyone: one row with every team, so the Circle's total counts everyone (AT-03).
  const teams = [...new Set(records.map((r) => r.team.trim()))].sort();
  const n = latestPerPerson(records).length;
  const all: TeamUnit = { key: "all", label: "All teams", teams, n, combined: false };
  const usable = teams.length > 0 && n >= floor && combineSmallTeams(records, floor).units.length > 0;
  const movement = usable ? withFirstDays(teamBoard({ ...input, records }, all, floor).movement, { ...input, records }, teams, floor) : null;
  return {
    floor,
    delivered: delivered({ ...input, records }, floor),
    movement,
    people: n,
    timeSaved: timeSaved(records, floor),
    cost: costLine(input, records, input.delivery),
  };
}

/** The change from `start` to `now` as a share of `start`, or null without a start (or a start of 0). */
export function relChange(now: number, start: number | null): number | null {
  return start === null || start === 0 ? null : (now - start) / start;
}
