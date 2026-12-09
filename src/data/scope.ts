// One Scope entity for teams, projects and departments (ADR-0039), with the baseline each one is compared with
// (ADR-0038). Scopes and baselines live in the data model and travel in the team pack, never in browser storage.
import type { Response } from "@/data/assessment";
import { GITHUB_COPILOT } from "@/data/adapters/github-copilot";
import type { ToolActivityDay } from "@/data/canonical";
import { handleKey, matchUsage, personKey, type HandleLink } from "@/data/matching";
import { inWindow, medianPhase, minusDays, phaseCounts, phasesFor, reach, WINDOW_DAYS, type Phase } from "@/data/phases";

export type ScopeKind = "team" | "project" | "department";

/** What a scope looked like the first time its data was loaded. Later loads are compared with it. */
export interface Baseline {
  /** The 28 days the values cover (YYYY-MM-DD). */
  start: string;
  end: string;
  /** When it was set, ISO time. */
  setOn: string;
  /** Values by name, for example `people`, `phase_median`, `phase_0` to `phase_4`. Null means no data, never 0. */
  values: Record<string, number | null>;
}

export interface Scope {
  id: string;
  kind: ScopeKind;
  name: string;
  /** The person IDs in it (GitHub handles today), lowercased. */
  members: string[];
  /** Repositories, for projects (B4). Empty for a team. */
  repos: string[];
  /** The department a team belongs to. */
  parent?: string;
  baseline?: Baseline;
}

export const MAX_SCOPES = 100;

export function teamScopeId(team: string): string {
  return `team:${team.trim().toLowerCase()}`;
}

/**
 * One team scope per team named in the loaded profiles, with its members' handles. A team kept from before
 * (for example from a team pack) keeps its baseline; projects and departments are kept as they are.
 */
export function teamScopes(records: readonly Response[], cur: readonly Scope[], suffix = ""): Scope[] {
  const teams = new Map<string, Scope>();
  for (const r of records) {
    const name = r.team.trim();
    if (!name) continue;
    const id = teamScopeId(name);
    const s = teams.get(id) ?? { id, kind: "team" as const, name, members: [], repos: [] };
    const h = r.handle ? handleKey(r.handle, suffix) : personKey(r);
    if (h && !s.members.includes(h)) s.members.push(h);
    teams.set(id, s);
  }
  const byId = new Map(cur.map((s) => [s.id, s]));
  const out = [...teams.values()].map((s) => {
    const old = byId.get(s.id);
    return { ...s, members: s.members.sort(), ...(old?.parent ? { parent: old.parent } : {}), ...(old?.baseline ? { baseline: old.baseline } : {}) };
  });
  // Teams with no profile loaded now keep their baseline too, so loading people a bit at a time loses nothing.
  const kept = cur.filter((s) => s.kind !== "team" || !teams.has(s.id));
  return [...out, ...kept].sort((a, b) => a.name.localeCompare(b.name)).slice(0, MAX_SCOPES);
}

/** The team of each person in the usage data, matched as Files & data matches them (handle, ending, work email, pairs). */
export function teamByPerson(activity: readonly ToolActivityDay[], records: readonly Response[], suffix: string, links: readonly HandleLink[]): Map<string, string> {
  const logins = [...new Set(activity.map((d) => d.person_key))];
  const rows = logins.map((login) => ({ login, days: 0, activeDays: 0, usedAgent: false, usedChat: false, lastDay: "" }));
  const { metrics } = matchUsage(rows, [...records], suffix, [...links]);
  const teamOf = new Map(records.filter((r) => personKey(r)).map((r) => [personKey(r), r.team.trim()] as const));
  const out = new Map<string, string>();
  for (const m of metrics) {
    const team = m.matchKey ? teamOf.get(m.matchKey) : undefined;
    if (team) out.set(m.login, teamScopeId(team));
  }
  return out;
}

/** The phase values a baseline keeps: how many people, the median phase and the count per phase. */
export function phaseValues(phases: readonly Phase[]): Record<string, number | null> {
  const counts = phaseCounts(phases);
  return {
    people: phases.length,
    phase_median: medianPhase(phases) ?? null,
    ...Object.fromEntries(Object.entries(counts).map(([p, n]) => [`phase_${p}`, n])),
  };
}

/** The phase of every person with usage in the 28 days ending on `end`: the highest in any tool (reach). */
function reachByPerson(activity: readonly ToolActivityDay[], end: string): Map<string, Phase> {
  const byPerson = new Map<string, { phase: Phase; tool: string }[]>();
  for (const p of phasesFor(activity, end).people) byPerson.set(p.person_key, [...(byPerson.get(p.person_key) ?? []), p]);
  return new Map([...byPerson].map(([k, ps]) => [k, reach(ps)!.phase]));
}

/**
 * Sets a baseline on every team that has none yet and has at least `minTeam` people with usage. The baseline is the
 * team's first 28 days loaded (ADR-0038 "first import"), so a load holding October and November together is compared
 * from October (decision 162). A team with too few people in those first days takes its latest 28 days instead; a
 * team below `minTeam` in both waits: a baseline is a team number too (ADR-0044). The days are the team's own, so
 * another team's later export (or the demo) never moves them (PR #51 review).
 * Returns the scopes and the names of the teams that got one now.
 */
export function ensureBaselines(
  scopes: readonly Scope[], activity: readonly ToolActivityDay[], teams: ReadonlyMap<string, string>, minTeam: number, now = new Date(),
): { scopes: Scope[]; set: string[] } {
  const copilot = activity.filter((d) => d.tool === GITHUB_COPILOT);
  const byTeam = new Map<string, ToolActivityDay[]>();
  for (const d of copilot) {
    const t = teams.get(d.person_key);
    if (!t) continue;
    const g = byTeam.get(t);
    if (g) g.push(d); else byTeam.set(t, [d]);
  }
  const set: string[] = [];
  const out = scopes.map((s) => {
    const days = byTeam.get(s.id);
    if (s.baseline || s.kind !== "team" || !days) return s;
    const { first, end } = dayRange(days);
    const firstFull = minusDays(first, -(WINDOW_DAYS - 1));
    for (const e of [...new Set([firstFull < end ? firstFull : end, end])]) {
      const phases = [...reachByPerson(days, e).values()];
      if (phases.length < Math.max(1, minTeam)) continue;
      set.push(s.name);
      return { ...s, baseline: { start: minusDays(e, WINDOW_DAYS - 1), end: e, setOn: now.toISOString(), values: phaseValues(phases) } };
    }
    return s;
  });
  return { scopes: out, set };
}

/** The first and last day in the rows ("" for none). */
export function dayRange(days: readonly Pick<ToolActivityDay, "date">[]): { first: string; end: string } {
  let first = "";
  let end = "";
  for (const d of days) {
    if (d.date > end) end = d.date;
    if (!first || d.date < first) first = d.date;
  }
  return { first, end };
}

/**
 * The usage days a team pack keeps: only people matched to a profile in this Circle, and only the 28 days to the
 * latest day, enough to work out phases again. Logins nobody in the Circle claims and older days stay out, so a pack
 * made from a large export stays small enough to load again.
 */
export function activityForPack(activity: readonly ToolActivityDay[], records: readonly Response[], suffix: string, links: readonly HandleLink[]): ToolActivityDay[] {
  let end = "";
  for (const d of activity) if (d.date > end) end = d.date;
  if (!end) return [];
  const matched = teamByPerson(activity, records, suffix, links);
  return inWindow(activity.filter((d) => matched.has(d.person_key)), end);
}
