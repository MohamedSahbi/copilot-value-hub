// Per-team rows for the value chain charts (step 4b). Definitions: docs/metric-definitions.md, part 2.
// Rows follow the Circle's floor (ADR-0032); callers pass countedRecords (ADR-0033).
import { QUESTIONS, type HubSettings, type Lens, type Response } from "@/data/assessment";
import { metricFor, type UserMetric } from "@/data/files";
import { groupFloor, voiceAuthor, voiceVisible } from "@/data/floors";
import { monthlyCost, roiRange, seats, stageChanges, creditsPer100Lines, type CostBreakdown, type Costs, type Missing, type Roi, type TeamCosts } from "@/data/value";

/** The latest profile per person (by handle); profiles without a handle each count once. */
export function latestPerPerson(records: Response[]): Response[] {
  const byHandle = new Map<string, Response>();
  const rest: Response[] = [];
  for (const r of records) {
    const h = r.handle?.trim().toLowerCase();
    if (!h) { rest.push(r); continue; }
    const cur = byHandle.get(h);
    if (!cur || r.submittedAt > cur.submittedAt) byHandle.set(h, r);
  }
  return [...byHandle.values(), ...rest];
}

export interface LensCount { lens: Lens; questionId: string; disagree: number; neutral: number; agree: number }

/** Answers to the lens statements, counted: 1–2 disagree, 3 neutral, 4–5 agree. Counts, never averages. */
export function lensCounts(people: Response[]): LensCount[] {
  return QUESTIONS.filter((q) => q.lens).map((q) => {
    const c = { lens: q.lens!, questionId: q.id, disagree: 0, neutral: 0, agree: 0 };
    for (const r of people) {
      const n = Number(r.answers[q.id]);
      if (!Number.isInteger(n) || n < 1 || n > 5) continue;
      if (n <= 2) c.disagree++; else if (n === 3) c.neutral++; else c.agree++;
    }
    return c;
  });
}

export interface TeamValue {
  team: string;
  department: string;
  /** People counted: the latest profile per person. */
  n: number;
  costs: TeamCosts;
  cost: CostBreakdown | null;
  missing: Missing[];
  /** Matched people with a usage line. */
  matched: number;
  seats: ReturnType<typeof seats> | null;
  /** Sums over matched people with the field; undefined when nobody has it. */
  credits?: number;
  linesAdded?: number;
  creditsPer100: number | null;
  trainingPerPerson?: number;
  /** Mean change in Fluency stage over people with two assessments, and how many. */
  stageChange: { mean: number; people: number } | null;
  roi: Roi | null;
  lens: LensCount[];
}

const sumOf = (ms: UserMetric[], k: "credits" | "locAdded") => {
  const have = ms.filter((m) => m[k] !== undefined);
  return have.length ? have.reduce((s, m) => s + m[k]!, 0) : undefined;
};

export function teamValues(records: Response[], metrics: UserMetric[], costs: Costs, settings: HubSettings): { rows: TeamValue[]; floor: number; hidden: number } {
  const people = latestPerPerson(records);
  const floor = groupFloor(settings, people);
  const useMetrics = settings.enabled.metrics && metrics.length > 0;
  const changes = stageChanges(records);
  const teams = [...new Set(people.map((r) => r.team))].sort();
  const all = teams.map((team): TeamValue => {
    const members = people.filter((r) => r.team === team);
    const ms = useMetrics ? members.map((r) => metricFor(metrics, r.handle)).filter((m): m is UserMetric => !!m) : [];
    const c = costs.teams[team] ?? {};
    const credits = sumOf(ms, "credits");
    const res = monthlyCost(c, credits);
    const cost = "cost" in res ? res.cost : null;
    const ch = changes.filter((x) => x.team === team);
    return {
      team, department: members[0].department, n: members.length, costs: c, cost, missing: "missing" in res ? res.missing : [],
      matched: ms.length,
      // One team: every login in the export is this team's (the export was split per team, ADR-0014).
      // Several teams: only logins matched to a profile can be placed in a team.
      seats: useMetrics && c.paidSeats !== undefined ? seats(c.paidSeats, teams.length === 1 ? metrics : ms, c.licencePrice) : null,
      credits, linesAdded: sumOf(ms, "locAdded"), creditsPer100: creditsPer100Lines(ms),
      trainingPerPerson: c.trainingHours !== undefined ? c.trainingHours / members.length : undefined,
      stageChange: ch.length ? { mean: Math.round((ch.reduce((s, x) => s + x.change, 0) / ch.length) * 100) / 100, people: ch.length } : null,
      roi: cost && c.hourlyCost ? roiRange(members, cost.total, c.hourlyCost) : null,
      lens: lensCounts(members),
    };
  });
  const rows = all.filter((r) => r.n >= floor);
  return { rows, floor, hidden: all.length - rows.length };
}

export interface Voice { kind: "Win" | "Frustration"; text: string; who: string }

/** Up to `max` comments from teams at or above the floor, same rules as the Team board's Voices (ADR-0032). */
export function voicesFor(records: Response[], settings: HubSettings, kind: Voice["kind"], max = 2): Voice[] {
  const people = latestPerPerson(records);
  const floor = groupFloor(settings, people);
  const teamLevel = settings.visibility === "team";
  const size = new Map<string, number>();
  for (const r of people) size.set(r.team, (size.get(r.team) ?? 0) + 1);
  const field = kind === "Win" ? "win" : "pain";
  return people
    .filter((r) => typeof r.answers[field] === "string" && (r.answers[field] as string).trim() && voiceVisible(r, size.get(r.team) ?? 0, people, floor, teamLevel, false))
    .slice(0, max)
    .map((r) => ({ kind, text: String(r.answers[field]).trim(), who: voiceAuthor(r, people, floor, teamLevel) }));
}
