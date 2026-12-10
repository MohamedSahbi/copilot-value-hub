// The numbers on the project lead's board, `/project` (step B4, ADR-0039, ADR-0044, ADR-0054, spec "Scope").
// A project is a set of repositories plus a roster the project lead types (GitHub handles or work emails), because
// the usage export doesn't say who worked in which repository. Delivery numbers come from the repositories; phases
// and credits come from the people on the roster. Every number is a total for the project, never one person, and
// nothing shows while the roster has fewer people than the Circle's "Hide teams with fewer than N people".
import type { Costs } from "@/data/costs";
import type { Response } from "@/data/assessment";
import { GITHUB_COPILOT } from "@/data/adapters/github-copilot";
import type { DeliveryRecord, RepoActivityDay, ToolActivityDay } from "@/data/canonical";
import { DELIVERY_WEEKS } from "@/data/delivery";
import { deliveryWeeks } from "@/data/value-board";
import { emailKey, handleKey, type HandleLink } from "@/data/matching";
import { inWindow, medianPhase, minusDays, phaseCounts, phasesFor, reach, WINDOW_DAYS, type Phase } from "@/data/phases";
import { cleanMembers } from "@/data/roster";
import { MAX_SCOPES, type Baseline, type Scope } from "@/data/scope";

/** A project can name up to this many repositories and people. */
export const MAX_REPOS = 50;
export const MAX_ROSTER = 200;
/** OUT-02 and OUT-03 need this many merged pull requests in the 28 days (spec section 8, rule 1). */
export const MIN_MERGED_PRS = 20;

const SEG = "[a-z0-9._-]{1,100}";
const REPO = new RegExp(`^${SEG}/${SEG}$`);
// Azure DevOps: organisation/project/repository, as the delivery kit writes it. A project name may hold spaces.
const AZURE_REPO = new RegExp(`^${SEG}/[a-z0-9._-][a-z0-9._ -]{0,99}/${SEG}$`);

/**
 * A repository key from what a lead types or pastes, lowercased: `owner/name` or a GitHub address, or
 * `organisation/project/repository` or an Azure DevOps address (the delivery file's repo_key, decision 194). "" when it isn't one.
 */
export function cleanRepo(x: string): string {
  let t = x.trim().toLowerCase().replace(/\.git$/, "").replace(/\/+$/, "");
  try { t = decodeURIComponent(t); } catch { /* keep as typed */ }
  t = t.replace(/^https?:\/\/github\.com\//, "")
    .replace(/^https?:\/\/(?:[^@/]+@)?dev\.azure\.com\/([^/]+)\/([^/]+)\/_git\/([^/?#]+).*$/, "$1/$2/$3")
    .replace(/^https?:\/\/([^./]+)\.visualstudio\.com\/([^/]+)\/_git\/([^/?#]+).*$/, "$1/$2/$3")
    .trim();
  return REPO.test(t) || AZURE_REPO.test(t) ? t : "";
}

/**
 * The repositories in a text, one per line or separated by commas, each once. Also what couldn't be read. Not by
 * spaces: an Azure DevOps project name may hold one.
 */
export function parseRepos(text: string): { repos: string[]; rejected: string[] } {
  const repos: string[] = [];
  const rejected: string[] = [];
  for (const part of text.split(/[\n,;]+/).map((l) => l.trim()).filter(Boolean)) {
    const r = cleanRepo(part);
    if (!r) rejected.push(part.slice(0, 60));
    else if (!repos.includes(r)) repos.push(r);
  }
  return { repos: repos.slice(0, MAX_REPOS), rejected };
}

/** One roster entry as a scope keeps it: the handle, the work email, or both separated by a space. */
export function rosterEntries(text: string): string[] {
  return cleanMembers(text, MAX_ROSTER).map((m) => [m.handle, m.email].filter(Boolean).join(" "));
}

/** The roster as text again, one person per line, for editing. */
export function rosterText(members: readonly string[]): string {
  return members.join("\n");
}

export function projectScopeId(name: string): string {
  return `project:${name.trim().toLowerCase().replace(/\s+/g, "-").slice(0, 100)}`;
}

/** Adds or replaces a project. Its baseline is kept while its repositories stay the same; teams are left as they are. */
export function saveProject(scopes: readonly Scope[], p: { id?: string; name: string; repos: string[]; members: string[] }): Scope[] {
  const id = p.id ?? projectScopeId(p.name);
  const old = scopes.find((s) => s.id === id);
  const sameRepos = !!old && old.repos.length === p.repos.length && old.repos.every((r) => p.repos.includes(r));
  const scope: Scope = { id, kind: "project", name: p.name.trim().slice(0, 80), members: p.members.slice(0, MAX_ROSTER), repos: p.repos.slice(0, MAX_REPOS), ...(sameRepos && old?.baseline ? { baseline: old.baseline } : {}) };
  return [...scopes.filter((s) => s.id !== id), scope].sort((a, b) => a.name.localeCompare(b.name)).slice(0, MAX_SCOPES);
}

export function removeProject(scopes: readonly Scope[], id: string): Scope[] {
  return scopes.filter((s) => s.id !== id);
}

export function projects(scopes: readonly Scope[]): Scope[] {
  return scopes.filter((s) => s.kind === "project");
}

/**
 * Which roster entry each usage login belongs to. A login matches an entry on its handle (with the Circle's handle
 * ending removed), on its work email, through a pairing made in Files and data, or through a loaded profile that
 * carries both the entry's email and the login's handle. The same rule as matching profiles (ADR-0021, ADR-0045).
 */
export function rosterLogins(
  members: readonly string[], logins: Iterable<string>, records: readonly Pick<Response, "handle" | "email">[], suffix: string, links: readonly HandleLink[],
): Map<string, number> {
  const byHandle = new Map<string, number>();
  const byEmail = new Map<string, number>();
  members.forEach((m, i) => {
    for (const id of m.split(" ")) {
      const e = emailKey(id);
      if (e) { if (!byEmail.has(e)) byEmail.set(e, i); continue; }
      const h = handleKey(id, suffix);
      if (h && !byHandle.has(h)) byHandle.set(h, i);
    }
  });
  // A profile with both IDs lets an entry typed as an email match the handle the usage export names.
  for (const r of records) {
    const e = emailKey(r.email);
    const h = handleKey(r.handle, suffix);
    if (e && h && byEmail.has(e) && !byHandle.has(h)) byHandle.set(h, byEmail.get(e)!);
  }
  const linked = new Map(links.map((l) => [handleKey(l.login), handleKey(l.handle, suffix)]));
  const out = new Map<string, number>();
  for (const login of logins) {
    const k = handleKey(login);
    const i = byEmail.get(emailKey(login)) ?? byHandle.get(handleKey(login, suffix)) ?? byHandle.get(linked.get(k) ?? "");
    if (i !== undefined) out.set(login, i);
  }
  return out;
}

/** A number that shows only when enough is behind it; otherwise why not. */
export type Shown<T> = { ok: true; value: T } | { ok: false; reason: "no-data" | "too-few-prs" | "too-few-people" };

export interface ProjectNumbers {
  /** The 28 days: from `start` to `end`. */
  start: string;
  end: string;
  /** People on the roster with Copilot use in the 28 days. */
  active: number;
  /** OUT-01: merged pull requests per active person per week. */
  prsPerPerson: Shown<number>;
  merged: number | null;
  /** OUT-02: share of merged pull requests an agent wrote, 0 to 1. */
  agentShare: Shown<number>;
  /** OUT-03: median of the daily medians and of the daily p90s, in hours. */
  firstReview: Shown<{ median: number; p90: number | null }>;
}

/**
 * Credits of the people on the roster. `low` and `high` (and how many are `shared` with another project) are null
 * when the people on other projects, or those on no other, are fewer than N: high minus low would then be those few
 * people's credits (ADR-0044, PR #60 review).
 */
export interface CreditsRange { low: number | null; expected: number; high: number | null; shared: number | null }

export interface ProjectBoard {
  /** People on the roster, and how many the Circle needs before anything shows. */
  roster: number;
  floor: number;
  /** False while the roster is under N: the board shows only how many people it needs. */
  ok: boolean;
  /** Repositories with at least one day in the loaded reports. */
  reposLoaded: string[];
  /** Roster entries matched to someone in the usage export; null when fewer than N, so no one can be checked one by one. */
  matched: number | null;
  now: ProjectNumbers | null;
  baseline: Baseline | null;
  /** A baseline to keep in the scope, the first time the project has enough data for one. */
  newBaseline: Baseline | null;
  /** DEP-01 for the people on the roster: people per phase now, and the median phase. */
  phases: Shown<{ counts: Record<Phase, number>; median: Phase | null; people: number }>;
  /** Credits of the people on the roster in the 28 days, as a range (ADR-0039). Null when the export has none. */
  credits: Shown<CreditsRange>;
  /** OUT-01 from the delivery file when no repository report covers the project (Azure Repos, decision 203). */
  fromDelivery: DeliveryOutput | null;
}

/** OUT-01 from the delivery file's merged pull requests: the latest 4 weeks, and the first 4 loaded as the starting point. */
export interface DeliveryOutput {
  from: string; to: string;
  /** Merged pull requests in the 4 weeks, and the people on the roster who used Copilot then. */
  prs: number | null; active: number;
  perPerson: Shown<number>;
  /** The first 4 weeks loaded, when they don't overlap the latest; null value when it didn't pass the same rules. */
  start: { from: string; to: string; perPerson: number | null } | null;
}

export interface ProjectInput {
  scope: Scope;
  scopes: readonly Scope[];
  activity: readonly ToolActivityDay[];
  repoActivity: readonly RepoActivityDay[];
  records: readonly Pick<Response, "handle" | "email">[];
  handleSuffix: string;
  handleLinks: readonly HandleLink[];
  floor: number;
  /** When a new starting point is set; pass a fixed time so the board gives the same result on every render. */
  now?: Date;
  /** Delivery file rows (O1), for OUT-01 when no repository report is loaded. */
  delivery?: readonly DeliveryRecord[];
}

const median = (xs: readonly number[]): number | null => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const sumOf = (xs: readonly (number | null)[]): number | null => (xs.some((x) => x !== null) ? xs.reduce<number>((s, x) => s + (x ?? 0), 0) : null);
const round = (x: number, d = 2) => Math.round(x * 10 ** d) / 10 ** d;

/** The delivery numbers for the 28 days ending on `end`. */
export function projectNumbers(repoDays: readonly RepoActivityDay[], active: number, end: string, floor: number): ProjectNumbers {
  const days = inWindow(repoDays, end);
  const merged = sumOf(days.map((d) => d.prs_merged));
  const prsPerPerson: Shown<number> = merged === null ? { ok: false, reason: "no-data" }
    : active < Math.max(1, floor) ? { ok: false, reason: "too-few-people" }
      : { ok: true, value: round(merged / active / (WINDOW_DAYS / 7)) };
  // OUT-02: only days that give both counts, so a missing count is never read as 0.
  const both = days.filter((d) => d.prs_merged !== null && d.prs_merged_ai_authored !== null);
  const bothMerged = both.reduce((s, d) => s + d.prs_merged!, 0);
  const agentShare: Shown<number> = !both.length ? { ok: false, reason: "no-data" }
    : bothMerged < MIN_MERGED_PRS ? { ok: false, reason: "too-few-prs" }
      : { ok: true, value: both.reduce((s, d) => s + d.prs_merged_ai_authored!, 0) / bothMerged };
  const timed = days.filter((d) => d.min_ready_to_first_review_median !== null);
  const reviewed = sumOf(timed.map((d) => d.review_prs ?? d.prs_merged));
  const m = median(timed.map((d) => d.min_ready_to_first_review_median!));
  const p = median(timed.flatMap((d) => (d.min_ready_to_first_review_p90 === null ? [] : [d.min_ready_to_first_review_p90])));
  const firstReview: ProjectNumbers["firstReview"] = m === null ? { ok: false, reason: "no-data" }
    : (reviewed ?? 0) < MIN_MERGED_PRS ? { ok: false, reason: "too-few-prs" }
      : { ok: true, value: { median: round(m / 60, 1), p90: p === null ? null : round(p / 60, 1) } };
  return { start: minusDays(end, WINDOW_DAYS - 1), end, active, prsPerPerson, merged, agentShare, firstReview };
}

/** The people on the roster who used Copilot in the 28 days ending on `end`, by roster entry. */
function activeEntries(days: readonly ToolActivityDay[], who: ReadonlyMap<string, number>, end: string): Set<number> {
  return new Set(inWindow(days, end).flatMap((d) => (who.has(d.person_key) ? [who.get(d.person_key)!] : [])));
}

/** Low = people on no other project, high = everyone, about = each person's credits split equally between their projects. */
export function creditsRange(people: readonly { credits: number; projects: number }[], floor: number): CreditsRange {
  const shared = people.filter((p) => p.projects > 1);
  const alone = people.filter((p) => p.projects === 1);
  const expected = round(people.reduce((s, p) => s + p.credits / p.projects, 0));
  const safe = (k: number) => k === 0 || k >= Math.max(1, floor);
  if (!safe(shared.length) || !safe(alone.length)) return { low: null, expected, high: null, shared: null };
  return { low: round(alone.reduce((s, p) => s + p.credits, 0)), expected, high: round(people.reduce((s, p) => s + p.credits, 0)), shared: shared.length };
}

/** How many projects each roster entry is on, matched by any of its IDs. */
function projectsPer(scope: Scope, all: readonly Scope[]): number[] {
  const others = projects(all).filter((s) => s.id !== scope.id);
  return scope.members.map((m) => {
    const ids = m.split(" ");
    return 1 + others.filter((o) => o.members.some((x) => x.split(" ").some((id) => ids.includes(id)))).length;
  });
}

/** `/project` for one project. Pure: the page keeps `newBaseline` in the scope. */
export function projectBoard(input: ProjectInput): ProjectBoard {
  const { scope, floor } = input;
  const n = Math.max(1, floor);
  const roster = scope.members.length;
  const repoDays = input.repoActivity.filter((d) => scope.repos.includes(d.repo_key));
  const reposLoaded = [...new Set(repoDays.map((d) => d.repo_key))].sort();
  const copilot = input.activity.filter((d) => d.tool === GITHUB_COPILOT);
  const who = rosterLogins(scope.members, new Set(copilot.map((d) => d.person_key)), input.records, input.handleSuffix, input.handleLinks);
  const mine = copilot.filter((d) => who.has(d.person_key));
  const found = new Set(who.values()).size;
  const matched = found >= n ? found : null;
  const empty: ProjectBoard = { roster, floor: n, ok: false, reposLoaded, matched: null, now: null, baseline: scope.baseline ?? null, newBaseline: null, phases: { ok: false, reason: "too-few-people" }, credits: { ok: false, reason: "too-few-people" }, fromDelivery: null };
  // ADR-0044 for projects: under N people on the roster, nothing shows but how many it needs.
  if (roster < n) return empty;

  let end = "";
  for (const d of repoDays) if (d.date > end) end = d.date;
  for (const d of mine) if (!repoDays.length && d.date > end) end = d.date;
  if (!end) return { ...empty, ok: true, phases: { ok: false, reason: "no-data" }, credits: { ok: false, reason: "no-data" } };

  const activeNow = activeEntries(mine, who, end);
  const now = projectNumbers(repoDays, activeNow.size, end, n);

  // DEP-01: each person once, at the highest phase in any tool (reach), per roster entry.
  const byEntry = new Map<number, Phase>();
  for (const p of phasesFor(mine, end).people) {
    const i = who.get(p.person_key);
    if (i === undefined) continue;
    const r = reach([p])!.phase;
    byEntry.set(i, Math.max(byEntry.get(i) ?? 0, r) as Phase);
  }
  const phaseList = [...byEntry.values()];
  const phases: ProjectBoard["phases"] = !mine.length ? { ok: false, reason: "no-data" }
    : phaseList.length < n ? { ok: false, reason: "too-few-people" }
      : { ok: true, value: { counts: phaseCounts(phaseList), median: medianPhase(phaseList) ?? null, people: phaseList.length } };

  // Credits of the people on the roster (ADR-0039): low = those on no other project, high = all, expected = split equally.
  const per = projectsPer(scope, input.scopes);
  const creditsBy = new Map<number, (number | null)[]>();
  for (const d of inWindow(mine, end)) {
    const i = who.get(d.person_key)!;
    creditsBy.set(i, [...(creditsBy.get(i) ?? []), d.credits_used]);
  }
  const entries = [...creditsBy].map(([i, xs]) => ({ i, c: sumOf(xs) })).filter((e): e is { i: number; c: number } => e.c !== null);
  const credits: ProjectBoard["credits"] = !entries.length ? { ok: false, reason: "no-data" }
    : creditsBy.size < n ? { ok: false, reason: "too-few-people" }
      : { ok: true, value: creditsRange(entries.map((e) => ({ credits: e.c, projects: per[e.i] })), n) };

  // The baseline: the project's first 28 days of repository data, once enough people on the roster used Copilot then (ADR-0038).
  let newBaseline: Baseline | null = null;
  if (!scope.baseline && repoDays.length) {
    let first = end;
    for (const d of repoDays) if (d.date < first) first = d.date;
    const firstEnd = minusDays(first, -(WINDOW_DAYS - 1));
    const e = firstEnd < end ? firstEnd : end;
    const act = activeEntries(mine, who, e);
    const b = projectNumbers(repoDays, act.size, e, n);
    // Only once both files are in and enough people used Copilot then: a report loaded before the usage export
    // must not fix a starting point that has no per-person number.
    if (b.prsPerPerson.ok) {
      newBaseline = {
        start: b.start, end: b.end, setOn: (input.now ?? new Date()).toISOString(),
        values: {
          people: act.size,
          prs_per_person: b.prsPerPerson.value,
          agent_share: b.agentShare.ok ? round(b.agentShare.value, 4) : null,
          first_review_h: b.firstReview.ok ? b.firstReview.value.median : null,
        },
      };
    }
  }
  const fromDelivery = repoDays.length ? null : deliveryOutput(input.delivery ?? [], scope.repos, (e) => activeEntries(mine, who, e).size, n);
  return { roster, floor: n, ok: true, reposLoaded, matched, now, baseline: scope.baseline ?? newBaseline, newBaseline, phases, credits, fromDelivery };
}

/**
 * OUT-01 for a project from the delivery file: merged pull requests in its repositories' rows, per person on the roster
 * who used Copilot in the same 4 weeks, per week. The same rules as the repository report: 20 merged PRs and N people.
 */
export function deliveryOutput(rows: readonly DeliveryRecord[], repos: readonly string[], activeBy: (end: string) => number, floor: number): DeliveryOutput | null {
  const want = new Set(repos.map((r) => r.toLowerCase()));
  const mine = rows.filter((r) => !!r.repo_key && want.has(r.repo_key.toLowerCase()));
  const w = deliveryWeeks(mine);
  if (!w) return null;
  const one = (from: string, to: string) => {
    const counts = mine.filter((r) => r.week_start >= from && r.week_start <= to && r.prs_merged !== null).map((r) => r.prs_merged!);
    const prs = counts.length ? counts.reduce((a, b) => a + b, 0) : null;
    const active = activeBy(to);
    const perPerson: Shown<number> = prs === null ? { ok: false, reason: "no-data" }
      : prs < MIN_MERGED_PRS ? { ok: false, reason: "too-few-prs" }
        : active < floor ? { ok: false, reason: "too-few-people" }
          : { ok: true, value: round(prs / active / DELIVERY_WEEKS) };
    return { prs, active, perPerson };
  };
  const now = one(w.now.from, w.now.to);
  const start = w.start ? one(w.start.from, w.start.to) : null;
  return { ...w.now, ...now, start: w.start && start ? { ...w.start, perPerson: start.perPerson.ok ? start.perPerson.value : null } : null };
}

/**
 * The credit price for a project's money line: the price per AI credit typed on Investment, when every team that has
 * one typed the same price. A project's people can come from several teams, so two prices give no money line.
 */
export function projectCreditPrice(costs: Costs): number | null {
  const prices = new Set(Object.values(costs.teams).flatMap((t) => (t.creditPrice !== undefined && t.creditPrice > 0 ? [t.creditPrice] : [])));
  return prices.size === 1 ? [...prices][0] : null;
}

