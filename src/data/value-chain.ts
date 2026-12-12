// Per-team cost rows for `/value` (step 4b; the value chain charts went in B5b). Definitions: docs/metric-definitions.md, part 2.
// Rows follow the Circle's floor (ADR-0032); callers pass countedRecords (ADR-0033).
import type { HubSettings, Response } from "@/data/assessment";
import { metricFor, type UserMetric } from "@/data/usage";
import { groupFloor } from "@/data/floors";
import { monthlyCost, roiRange, seats, type CostBreakdown, type Costs, type Missing, type Roi, type TeamCosts } from "@/data/value";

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
  roi: Roi | null;
  /** Values held back because their own group is under the floor (ADR-0032), as short notes. */
  held: { seats?: string; output?: string; roi?: string };
  /** With several teams and the usage export loaded, no one in this team is matched to it: active seats can't be counted. */
  noneMatched: boolean;
  /** Why "credit price or total" is missing when a price alone can't work: the export has no credits, or they are held back. */
  creditWhy?: "no credits in export" | "held back";
}

const sumOf = (ms: UserMetric[], k: "credits") => {
  const have = ms.filter((m) => m[k] !== undefined);
  return have.length ? have.reduce((s, m) => s + m[k]!, 0) : undefined;
};

export function teamValues(records: Response[], metrics: UserMetric[], costs: Costs, settings: HubSettings): { rows: TeamValue[]; floor: number; hidden: number } {
  const people = latestPerPerson(records);
  const floor = groupFloor(settings, people);
  const useMetrics = metrics.length > 0;
  const teams = [...new Set(people.map((r) => r.team))].sort();
  const all = teams.map((team): TeamValue => {
    const members = people.filter((r) => r.team === team);
    const ms = useMetrics ? members.map((r) => metricFor(metrics, r.handle)).filter((m): m is UserMetric => !!m) : [];
    // Costs per team switched off in Settings: no money on the page, even from a loaded team pack.
    const c = (settings.costs && Object.hasOwn(costs.teams, team) ? costs.teams[team] : undefined) ?? {};
    // With too few matched people the credits stay hidden, so they don't go into the cost either:
    // otherwise they could be worked out from the total (ADR-0032). The typed credit total is used instead.
    const creditsHeld = ms.length > 0 && ms.length < floor && sumOf(ms, "credits") !== undefined;
    const res = monthlyCost(c, creditsHeld ? undefined : sumOf(ms, "credits"));
    const cost = "cost" in res ? res.cost : null;
    // Each value comes from its own group (matched people, people who reassessed, people who answered).
    // A group under the floor would show one person's own numbers, so the value is held back (ADR-0032).
    const under = (n: number) => n > 0 && n < floor;
    const held: TeamValue["held"] = {};
    const seatGroup = teams.length === 1 ? floor : ms.length; // one team: the export is the team's, not a subgroup
    // Several teams and no one here matched: every paid seat would look idle. Say "no one matched" instead.
    const noneMatched = useMetrics && teams.length > 1 && ms.length === 0;
    let seatRow = useMetrics && c.paidSeats !== undefined && !noneMatched ? seats(c.paidSeats, teams.length === 1 ? metrics : ms, c.licencePrice) : null;
    if (seatRow && under(seatGroup)) { seatRow = null; held.seats = `Fewer than ${floor} people in ${team} are matched to the usage export.`; }
    let credits = sumOf(ms, "credits");
    if (under(ms.length)) { credits = undefined; held.output = `Fewer than ${floor} people in ${team} are matched to the usage export.`; }
    let roi = cost && (c.hourlyCost ?? 0) > 0 ? roiRange(members, cost.total, c.hourlyCost!) : null;
    if (roi && under(roi.people)) { roi = null; held.roi = `Fewer than ${floor} people in ${team} answered how much time they save.`; }
    const missing = "missing" in res ? res.missing : [];
    let creditWhy: TeamValue["creditWhy"];
    if (missing.includes("credit price or total") && c.creditTotal === undefined) {
      if (creditsHeld) creditWhy = "held back";
      else if (ms.length > 0 && sumOf(ms, "credits") === undefined && c.creditPrice !== undefined) creditWhy = "no credits in export";
    }
    return {
      team, department: members[0].department, n: members.length, costs: c, cost, missing, noneMatched, creditWhy,
      matched: ms.length, seats: seatRow, credits, roi, held,
    };
  });
  const rows = all.filter((r) => r.n >= floor);
  return { rows, floor, hidden: all.length - rows.length };
}

/** What a team still needs for its ROI, in words. A credit price alone can't work when the credits are missing or held back. */
export function missingText(r: Pick<TeamValue, "missing" | "creditWhy">): string {
  return r.missing.map((m) => {
    if (m !== "credit price or total") return m;
    if (r.creditWhy === "no credits in export") return "the month's credit total (this usage export has no AI credits, so the credit price can't be used)";
    if (r.creditWhy === "held back") return "the month's credit total (the team's credits are held back because too few people in it are matched; see Settings, Your Circle)";
    return m;
  }).join(", ");
}
