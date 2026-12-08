import { SAMPLE_RESPONSES, type Response } from "@/data/assessment";
import { hasCosts, mergeCosts, sameCurrency, type Costs, type TeamCosts } from "@/data/costs";
import type { UserMetric } from "@/data/usage";

// The demo: invented teams and people, loaded only when someone asks for it (not on first open),
// so a real Circle never starts with someone else's data on its board.

const SAMPLE_IDS = new Set(SAMPLE_RESPONSES.map((r) => r.id));

/** The sample developer whose profile the demo offers to open: a junior developer with tips and a growth plan. */
export const DEMO_PROFILE_ID = "seed-2";

export function isSample(r: Pick<Response, "id">): boolean {
  return SAMPLE_IDS.has(r.id);
}

/** True while any of the demo's invented people are on the page. */
export function inDemo(records: readonly Response[]): boolean {
  return records.some(isSample);
}

/** Adds the demo's people to what is loaded, once. What the person loaded or filled in stays. */
export function withDemo(records: readonly Response[]): Response[] {
  const have = new Set(records.map((r) => r.id));
  return [...SAMPLE_RESPONSES.filter((r) => !have.has(r.id)), ...records];
}

/** Takes the demo's people out again and keeps everything else. */
export function withoutDemo(records: readonly Response[]): Response[] {
  return records.filter((r) => !isSample(r));
}

/** Nothing loaded or typed in yet: no profiles, no usage rows and no costs. The landing page shows then. */
export function nothingLoaded(state: { records: readonly unknown[]; metrics: readonly unknown[]; costs: Costs }): boolean {
  return state.records.length === 0 && state.metrics.length === 0 && !hasCosts(state.costs);
}

// ---------- Usage and costs for the demo ----------
// Invented like the people: one month of usage for the sample handles, and one month of costs per sample team,
// so Investment and the value chain charts have something to show. Nothing here comes from a real export.

/** The stamp on the demo's costs: older than anything typed or loaded, so a team pack's costs always win, and leaving the demo keeps them. */
export const DEMO_STAMP = "2000-01-01T00:00:00Z";
const DAYS = 21;
// Active days in the month by how often the person said they use Copilot (u1).
const ACTIVE: Record<string, number> = { daily: 19, most: 15, weekly: 8, monthly: 3 };
// One person has a seat but no usage row, so the demo shows an idle seat and an unmatched profile.
const NO_USAGE = new Set(["psimkova"]);

/** One month of invented usage per sample handle, worked out from the person's own answers so the two agree. */
export const DEMO_METRICS: readonly UserMetric[] = SAMPLE_RESPONSES.filter((r) => r.handle && !NO_USAGE.has(r.handle)).map((r, i) => {
  const active = ACTIVE[String(r.answers.u1)] ?? 5;
  const tools = (r.answers.a1 as string[] | undefined) ?? [];
  const agent = tools.includes("agent") || tools.includes("cloud");
  const agentDays = agent ? Math.max(1, Math.round(active * (tools.includes("cloud") ? 0.6 : 0.3))) : 0;
  const interactions = active * (6 + (i % 4) * 3);
  const generations = active * (9 + (i % 3) * 4);
  return {
    login: r.handle!, days: DAYS, activeDays: active, interactions, generations, acceptances: Math.round(generations * 0.32),
    usedAgent: agent, usedChat: tools.includes("chat"), lastDay: "2026-11-28",
    credits: Math.round((agentDays * 14 + active * 2.5) * 100) / 100,
    locAdded: generations * 11, locSuggested: generations * 16, agentDays,
    usedCli: tools.includes("cli"), usedCloudAgent: tools.includes("cloud"), usedCodeReview: tools.includes("review"),
    skills: tools.length > 4 ? 3 : 1, mcpServers: tools.includes("mcp") ? 2 : 0, customAgents: tools.length > 5 ? 1 : 0,
  } satisfies UserMetric;
});

const team = (paidSeats: number, trainingHours: number, practiceHours: number): TeamCosts =>
  ({ paidSeats, licencePrice: 39, creditPrice: 0.04, trainingHours, practiceHours, hourlyCost: 65 });

/** One month of invented costs per sample team, in EUR. Each team has a seat more than its people, or none. */
export const DEMO_COSTS: Costs = {
  currency: "EUR",
  teams: {
    "Customer Portal": team(5, 12, 16),
    "Fleet Insights": team(4, 4, 2),
    "Tools Connectivity": team(4, 16, 24),
    "Cloud Automation": team(5, 8, 10),
    "Data Platform": team(1, 0, 0),
  },
  updated: Object.fromEntries(["Customer Portal", "Fleet Insights", "Tools Connectivity", "Cloud Automation", "Data Platform"].map((t) => [t, DEMO_STAMP])),
};

interface DemoParts { records: Response[]; metrics: UserMetric[]; costs: Costs }

const isDemoMetric = (m: UserMetric) => (DEMO_METRICS as UserMetric[]).includes(m);
/** A team's costs are the demo's while they still carry the demo's stamp: typing a cost gives it a newer one. */
const isDemoTeam = (c: Costs, t: string) => t in DEMO_COSTS.teams && c.updated?.[t] === DEMO_STAMP;

/**
 * Adds the demo: its people, its usage rows and its costs. What the person loaded wins: a usage row for the same
 * login and a team that already has costs are left as they are, and so is a currency label already set.
 */
export function addDemo<T extends DemoParts>(cur: T): T {
  const logins = new Set(cur.metrics.map((m) => m.login.toLowerCase()));
  const teams = { ...cur.costs.teams };
  const updated = { ...cur.costs.updated };
  for (const [t, c] of Object.entries(DEMO_COSTS.teams)) {
    // A team with costs, or one the person cleared on purpose (it has a stamp), stays theirs.
    if (teams[t] && (Object.keys(teams[t]).length || updated[t])) continue;
    teams[t] = c;
    updated[t] = DEMO_STAMP;
  }
  return {
    ...cur,
    records: withDemo(cur.records),
    metrics: [...cur.metrics, ...DEMO_METRICS.filter((m) => !logins.has(m.login.toLowerCase()))],
    costs: cur.costs.currency.trim()
      ? { ...cur.costs, teams, updated }
      : { ...cur.costs, currency: DEMO_COSTS.currency, teams, updated, demoCurrency: true },
  };
}

/**
 * The person's own costs: the demo's teams left out, and the demo's currency label too unless own costs are left.
 * A demo team whose costs the person changed has a newer stamp, so it counts as theirs, invented numbers included.
 */
export function ownCosts(c: Costs): Costs {
  const keep = Object.keys(c.teams).filter((t) => !isDemoTeam(c, t));
  const teams = Object.fromEntries(keep.map((t) => [t, c.teams[t]]));
  const updated = Object.fromEntries(Object.entries(c.updated ?? {}).filter(([t]) => keep.includes(t)));
  // The demo's label goes with it, unless the person has costs of their own by then. A label they typed always stays.
  const currency = c.demoCurrency && !hasCosts({ currency: "", teams }) ? "" : c.currency;
  return { currency, teams, updated };
}

/**
 * The costs to show: the demo's invented costs are in EUR, so while the label says another currency
 * (a pack in USD loaded during the demo, or a label typed over) they are left out rather than relabelled.
 */
export function shownCosts(c: Costs): Costs {
  if (sameCurrency(c.currency, DEMO_COSTS.currency) || !Object.keys(c.teams).some((t) => isDemoTeam(c, t))) return c;
  return { ...ownCosts(c), currency: c.currency };
}

/** True when the demo's costs are on the page but hidden, because the label is not theirs. */
export function demoCostsHidden(c: Costs): boolean {
  return shownCosts(c) !== c;
}

/**
 * Loads a team pack's costs over the page's, as `mergeCosts` does, but the demo's costs never count: a pack's
 * team always replaces a demo team (even a pack with no stamps), and the pack's currency label is weighed only
 * against the person's own. Demo teams the pack doesn't name stay, until the demo is left.
 */
export function mergeOverDemo(current: Costs, incoming: Costs, packCreatedAt = ""): ReturnType<typeof mergeCosts> {
  const res = mergeCosts(ownCosts(current), incoming, packCreatedAt);
  const teams = new Map(Object.entries(res.costs.teams));
  const updated = new Map(Object.entries(res.costs.updated ?? {}));
  let demoLeft = false;
  for (const t of Object.keys(current.teams)) {
    if (!isDemoTeam(current, t) || teams.has(t)) continue;
    teams.set(t, current.teams[t]);
    updated.set(t, DEMO_STAMP);
    demoLeft = true;
  }
  const fromDemo = !res.costs.currency && demoLeft && !!current.demoCurrency;
  const currency = res.costs.currency || (demoLeft ? current.currency : "");
  return { ...res, costs: { currency, teams: Object.fromEntries(teams), updated: Object.fromEntries(updated), ...(fromDemo ? { demoCurrency: true } : {}) } };
}

/** Takes the demo out again: its people, its usage rows and the costs it added. Everything the person added stays. */
export function removeDemo<T extends DemoParts>(cur: T): T {
  return { ...cur, records: withoutDemo(cur.records), metrics: cur.metrics.filter((m) => !isDemoMetric(m)), costs: ownCosts(cur.costs) };
}

/** True when any part of the demo is on the page: exports then leave it out and say so. */
export function hasDemo(cur: DemoParts): boolean {
  return inDemo(cur.records) || cur.metrics.some(isDemoMetric) || Object.keys(cur.costs.teams).some((t) => isDemoTeam(cur.costs, t));
}
