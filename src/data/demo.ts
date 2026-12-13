import { SAMPLE_RESPONSES, type Response } from "@/data/assessment";
import type { FluencySummary } from "@/data/fluency";
import { hasCosts, mergeCosts, sameCurrency, type Costs, type TeamCosts } from "@/data/costs";
import type { UserMetric } from "@/data/usage";
import { GITHUB_COPILOT } from "@/data/adapters/github-copilot";
import { mergeRepoActivity, type DeliveryRecord, type RepoActivityDay, type Surface, type ToolActivityDay } from "@/data/canonical";
import { deliveryKey } from "@/data/delivery";
import { mergeStories, type ValueStory } from "@/data/stories";
import type { HubSettings } from "@/data/assessment";
import type { HandleLink } from "@/data/matching";
import { teamScopeId, type Scope } from "@/data/scope";
import { withUsage } from "@/data/with-usage";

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
// so the cost card on /value has something to show. Nothing here comes from a real export.

/** The stamp on the demo's costs: older than anything typed or loaded, so a team pack's costs always win, and leaving the demo keeps them. */
export const DEMO_STAMP = "2000-01-01T00:00:00Z";
const DAYS = 21;
// Active days in the month by how often the person said they use Copilot (u1).
const ACTIVE: Record<string, number> = { daily: 19, most: 15, weekly: 8, monthly: 3 };
// One person has a seat but no usage row, so the demo shows an idle seat and an unmatched profile.
const NO_USAGE = new Set(["dev-petra-sample"]);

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

// ---------- Canonical usage days for the boards ----------
// 94 invented days (27 Aug to 29 Nov 2026) per sample handle, so `/team` has a baseline (the first 28 days),
// movement since then and "ready for a next step" (ADR-0038). Some people took up a new way of working in
// October (`MOVERS`); the others work as they did. Nothing here comes from a real export.

const DEMO_FIRST = "2026-08-27";
const DEMO_DAYS = 94;
/** The day the movers start using their newest surface. Before it they work one phase lower. */
const DEMO_SWITCH = "2026-09-30";
const MOVERS = new Set(["dev-lucie-sample", "dev-jonas-sample", "dev-sofie-sample", "dev-katerina-sample", "dev-radek-sample", "dev-tereza-sample", "dev-wout-sample"]);
const SURFACE_OF: Record<string, Surface> = { completion: "completion", chat: "chat", agent: "ide_agent", cli: "cli", cloud: "cloud_agent", review: "code_review_active", app: "app" };
/** The surface a mover adds in October: the one that lifts their phase. */
const NEWEST: readonly Surface[] = ["app", "cli", "code_review_active", "cloud_agent", "ide_agent"];
/** GitHub's own label for the phase the plan reaches, as the export would carry it. */
function demoLabel(s: readonly Surface[]): string {
  const delegate = ["cli", "cloud_agent", "code_review_active"].filter((x) => s.includes(x as Surface)).length;
  if (s.includes("app") || delegate >= 2) return "Phase 3";
  if (delegate === 1) return "Phase 2";
  return s.includes("completion") || s.includes("ide_agent") ? "Phase 1" : "No Cohort";
}
const onDay = (u: string, day: string): boolean => {
  const d = new Date(`${day}T00:00:00Z`);
  const wd = d.getUTCDay();
  if (u === "monthly") return d.getUTCDate() === 15;
  if (wd === 0 || wd === 6) return false;
  if (u === "daily") return true;
  if (u === "most") return wd !== 3 && wd !== 5;
  return wd === 2;
};

export const DEMO_ACTIVITY: readonly ToolActivityDay[] = SAMPLE_RESPONSES.filter((r) => r.handle && !NO_USAGE.has(r.handle)).flatMap((r) => {
  const plan = ((r.answers.a1 as string[] | undefined) ?? []).map((t) => SURFACE_OF[t]).filter((x): x is Surface => !!x);
  const dropped = MOVERS.has(r.handle!) ? NEWEST.find((x) => plan.includes(x)) : undefined;
  const early = plan.filter((x) => x !== dropped);
  const u = String(r.answers.u1);
  const out: ToolActivityDay[] = [];
  let k = 0;
  for (let i = 0; i < DEMO_DAYS; i++) {
    const date = new Date(Date.parse(`${DEMO_FIRST}T00:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10);
    if (!onDay(u, date)) continue;
    const use = date < DEMO_SWITCH ? early : plan;
    // Completions and chat on every active day; agents and review on every other one.
    const surfaces = use.filter((x) => x === "completion" || x === "chat" || k % 2 === 0);
    k += 1;
    // Credits: a little for completions and chat, more on days with agents or review (like DEMO_METRICS).
    const credits = surfaces.some((x) => x !== "completion" && x !== "chat") ? 16.5 : 2.5;
    if (surfaces.length) out.push({ person_key: r.handle!, tool: GITHUB_COPILOT, date, surfaces, credits_used: credits, vendor_phase: demoLabel(use) });
  }
  return out;
});

// ---------- Projects for `/project` (B4) ----------
// Two invented projects: their repositories and the roster a project lead would type. One person is on both, so the
// credits range shows how a shared person is split. The repository days are invented like the usage days: agent-written
// pull requests rise after October, and time to first review grows a little with them. No real repository or person.

export const DEMO_PROJECTS: readonly Scope[] = [
  { id: "project:checkout-revamp", kind: "project", name: "Checkout revamp", repos: ["demo-org/checkout-web", "demo-org/checkout-api"], members: ["dev-tomas-sample", "dev-lucie-sample", "dev-marek-sample", "dev-radek-sample", "dev-bram-sample", "dev-jan-sample"] },
  { id: "project:fleet-map", kind: "project", name: "Fleet map", repos: ["demo-org/fleet-map"], members: ["dev-jonas-sample", "dev-sofie-sample", "dev-tereza-sample", "dev-lotte-sample", "dev-anna-sample", "dev-jan-sample"] },
];
const DEMO_PROJECT_IDS = new Set(DEMO_PROJECTS.map((p) => p.id));

export const DEMO_REPO_ACTIVITY: readonly RepoActivityDay[] = DEMO_PROJECTS.flatMap((p) => p.repos).flatMap((repo, ri) => {
  const out: RepoActivityDay[] = [];
  for (let i = 0; i < DEMO_DAYS; i++) {
    const date = new Date(Date.parse(`${DEMO_FIRST}T00:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10);
    const wd = new Date(`${date}T00:00:00Z`).getUTCDay();
    if (wd === 0 || wd === 6) continue;
    const later = date >= DEMO_SWITCH;
    const merged = 2 + ((i + ri) % 3) + (later ? 1 : 0);
    const agent = later ? (i % 2) + (ri === 0 ? 1 : 0) : i % 4 === 0 ? 1 : 0;
    out.push({
      repo_key: repo, tool: GITHUB_COPILOT, date, prs_merged: merged, prs_merged_ai_authored: Math.min(agent, merged),
      prs_merged_ai_reviewed: Math.min(merged, later ? 2 : 1), prs_created_by_agent: agent + (later ? 1 : 0),
      min_to_merge_median: (later ? 520 : 460) + ((i * 37) % 180), min_ready_to_first_review_median: (later ? 210 : 170) + ((i * 53) % 90),
      min_ready_to_first_review_p90: (later ? 900 : 720) + ((i * 71) % 240), review_prs: merged,
    });
  }
  return out;
});
const DEMO_REPO_SET: ReadonlySet<RepoActivityDay> = new Set(DEMO_REPO_ACTIVITY);

const DEMO_TEAM_IDS = new Set(SAMPLE_RESPONSES.map((r) => teamScopeId(r.team)));
const DEMO_DAY_SET: ReadonlySet<ToolActivityDay> = new Set(DEMO_ACTIVITY);
const isDemoDay = (d: ToolActivityDay) => DEMO_DAY_SET.has(d);

const team = (paidSeats: number, trainingHours: number, practiceHours: number): TeamCosts =>
  ({ paidSeats, licencePrice: 39, creditPrice: 0.04, trainingHours, practiceHours, hourlyCost: 65 });

/** One month of invented costs per sample team, in EUR. Each team has a seat more than its people, or none. */
export const DEMO_COSTS: Costs = {
  currency: "EUR",
  teams: {
    "Customer Portal": team(6, 12, 16),
    "Fleet Insights": team(5, 4, 2),
    "Tools Connectivity": team(4, 16, 24),
    "Cloud Automation": team(6, 8, 10),
    "Data Platform": team(2, 0, 0),
  },
  updated: Object.fromEntries(["Customer Portal", "Fleet Insights", "Tools Connectivity", "Cloud Automation", "Data Platform"].map((t) => [t, DEMO_STAMP])),
};

// One delivery row per sample team and week, as the delivery kit's script writes them: invented, no people.
// Customer Portal merges more and bigger PRs over the weeks while its time to first review grows, so the tile has a story.
const DEMO_WEEKS = 13;
const DEMO_FIRST_WEEK = "2026-08-31";
// Lead time (hours) shrinks a little each week; one deployment in a few fails, about as often at the end as at the start (B3a).
// `unreviewed`: the share of merged PRs with no review by someone other than their author.
const DEMO_PACE: Record<string, { prs: number; size: number; review: number; grow: number; lead: number; unreviewed: number }> = {
  "Customer Portal": { prs: 7, size: 120, review: 4, grow: 0.08, lead: 90, unreviewed: 0.15 },
  "Fleet Insights": { prs: 5, size: 90, review: 6, grow: 0, lead: 70, unreviewed: 0.1 },
  "Tools Connectivity": { prs: 6, size: 150, review: 5, grow: 0.03, lead: 100, unreviewed: 0.2 },
  "Cloud Automation": { prs: 8, size: 70, review: 3, grow: -0.02, lead: 50, unreviewed: 0.3 },
  "Data Platform": { prs: 2, size: 200, review: 12, grow: 0, lead: 160, unreviewed: 0.4 },
};
export const DEMO_DELIVERY: readonly DeliveryRecord[] = Object.entries(DEMO_PACE).flatMap(([team, p]) =>
  Array.from({ length: DEMO_WEEKS }, (_, i) => {
    const week_start = new Date(Date.parse(`${DEMO_FIRST_WEEK}T00:00:00Z`) + i * 7 * 86_400_000).toISOString().slice(0, 10);
    const f = 1 + p.grow * i;
    const wobble = [0, 1, -1, 2, 0, -1][i % 6];
    const round1 = (x: number) => Math.round(x * 10) / 10;
    const prs_merged = Math.max(0, Math.round(p.prs * f) + wobble);
    return {
      team_key: team, repo_key: null, week_start, prs_merged,
      pr_size_median: Math.round(p.size * f), pr_size_p90: Math.round(p.size * f * 4),
      review_hours_median: round1(p.review * f * f), review_hours_p90: round1(p.review * f * f * 5),
      lead_time_hours_median: round1(p.lead * (1 - 0.012 * i)), deploys: 3 + (i % 3), change_failure_rate: i % 4 === 1 ? round1(10 / (3 + (i % 3))) / 10 : 0,
      rework_rate: null, incidents: null,
      vuln_fix_days_median: null, share_new_work: null, reviews_per_reviewer: round1(1.5 + (p.prs * f) / 4),
      prs_unreviewed: Math.round(prs_merged * p.unreviewed),
    };
  }));
const DEMO_DELIVERY_SET: ReadonlySet<DeliveryRecord> = new Set(DEMO_DELIVERY);

// Three invented value stories for `/value` (OC-06), about sample teams, never people.
export const DEMO_STORIES: readonly ValueStory[] = [
  { id: "demo-story-1", title: "Release notes drafted by an agent", team: "Customer Portal", type: "Time back", problem: "Writing release notes took a lead half a day each sprint. An agent drafts them from merged pull requests; the lead checks them in 30 minutes.", low: 4000, high: 9000, evidence: "Hours logged on release notes, before and after", added: "2026-11-12" },
  { id: "demo-story-2", title: "Old reporting service moved in two weeks", team: "Cloud Automation", type: "Cost avoided", problem: "A move planned for a quarter, with an outside contractor, was done by the team with Copilot CLI and the cloud agent.", low: 30000, high: 80000, evidence: "The contractor quote that was not needed", added: "2026-10-28" },
  { id: "demo-story-3", title: "Fewer failed releases from test gaps", team: "Fleet Insights", type: "Quality", problem: "An agent writes missing tests for every pull request it reviews; releases rolled back for untested code went from three a quarter to none.", low: 6000, high: 30000, evidence: "OC-02 change failure rate", added: "2026-11-20" },
];
const DEMO_STORY_SET: ReadonlySet<ValueStory> = new Set(DEMO_STORIES);

interface DemoParts {
  records: Response[]; metrics: UserMetric[]; costs: Costs;
  /** Delivery rows. When present, the demo adds its own; a team's week the person loaded stays theirs. */
  delivery?: DeliveryRecord[];
  /** The hub's canonical rows. When present, the demo adds its usage days and sets its teams' baselines. */
  activity?: ToolActivityDay[]; scopes?: Scope[]; settings?: HubSettings; handleLinks?: HandleLink[];
  /** Repository days for `/project`. When present, the demo adds its projects and their days. */
  repoActivity?: RepoActivityDay[];
  /** Value stories for `/value`. When present, the demo adds its own. */
  stories?: ValueStory[];
}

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
  const next = {
    ...cur,
    records: withDemo(cur.records),
    metrics: [...cur.metrics, ...DEMO_METRICS.filter((m) => !logins.has(m.login.toLowerCase()))],
    costs: cur.costs.currency.trim()
      ? { ...cur.costs, teams, updated }
      : { ...cur.costs, currency: DEMO_COSTS.currency, teams, updated, demoCurrency: true },
  };
  if (next.stories) next.stories = mergeStories(DEMO_STORIES, next.stories);
  if (next.delivery) {
    const have = new Set(next.delivery.map(deliveryKey));
    next.delivery = [...next.delivery, ...DEMO_DELIVERY.filter((d) => !have.has(deliveryKey(d)))];
  }
  // The usage days go in the way a loaded export does, so the demo's teams get their baselines the same way.
  if (!next.activity || !next.scopes || !next.settings || !next.handleLinks) return next;
  const parts = { records: next.records, settings: next.settings, handleLinks: next.handleLinks, activity: next.activity, scopes: next.scopes };
  const { next: used } = withUsage(parts, DEMO_ACTIVITY);
  if (!next.repoActivity) return { ...next, activity: used.activity, scopes: used.scopes };
  // A project the person set up with the same name stays theirs.
  const have = new Set(used.scopes.map((s) => s.id));
  const scopes = [...used.scopes, ...DEMO_PROJECTS.filter((p) => !have.has(p.id))].sort((a, b) => a.name.localeCompare(b.name));
  return { ...next, activity: used.activity, scopes, repoActivity: mergeRepoActivity(DEMO_REPO_ACTIVITY, next.repoActivity) };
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
  return { currency, teams, updated, ...(c.share !== undefined ? { share: c.share } : {}) };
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
  const share = res.costs.share;
  return { ...res, costs: { currency, teams: Object.fromEntries(teams), updated: Object.fromEntries(updated), ...(fromDemo ? { demoCurrency: true } : {}), ...(share !== undefined ? { share } : {}) } };
}

/** Takes the demo out again: its people, its usage rows and the costs it added. Everything the person added stays. */
export function removeDemo<T extends DemoParts>(cur: T): T {
  const records = withoutDemo(cur.records);
  const out = { ...cur, records, metrics: cur.metrics.filter((m) => !isDemoMetric(m)), costs: ownCosts(cur.costs) };
  if (cur.activity) out.activity = cur.activity.filter((d) => !isDemoDay(d));
  if (cur.repoActivity) out.repoActivity = cur.repoActivity.filter((d) => !DEMO_REPO_SET.has(d));
  if (cur.delivery) out.delivery = cur.delivery.filter((d) => !DEMO_DELIVERY_SET.has(d));
  if (cur.stories) out.stories = cur.stories.filter((s) => !DEMO_STORY_SET.has(s));
  // A demo team's scope goes with it, unless someone loaded keeps the team.
  if (cur.scopes) {
    const real = new Set(records.map((r) => teamScopeId(r.team)));
    // The demo's projects go too, unless the person changed one (it is then a new object, theirs).
    out.scopes = cur.scopes.filter((s) => (!DEMO_TEAM_IDS.has(s.id) || real.has(s.id)) && !(DEMO_PROJECT_IDS.has(s.id) && DEMO_PROJECTS.some((p) => p.id === s.id && p.repos === s.repos)));
  }
  return out;
}

/** True when any part of the demo is on the page: exports then leave it out and say so. */
export function hasDemo(cur: DemoParts): boolean {
  return inDemo(cur.records) || cur.metrics.some(isDemoMetric) || !!cur.activity?.some(isDemoDay) || !!cur.repoActivity?.some((d) => DEMO_REPO_SET.has(d)) || !!cur.delivery?.some((d) => DEMO_DELIVERY_SET.has(d)) || !!cur.stories?.some((s) => DEMO_STORY_SET.has(s)) || Object.keys(cur.costs.teams).some((t) => isDemoTeam(cur.costs, t));
}

/** The demo developer's "More questions" answers (invented), only for `/me`, under the sample profile's own answers. */
export const DEMO_ME_MORE: Readonly<Record<string, string | string[]>> = {
  d1: "2-4", exp2: "4", exp3: "1-2", exp4: "lt1", c2: "typical", needs: ["time", "reviews"],
  win: "Test scaffolding for a new service in an hour.", pain: "The agent loses track in our large repo.",
};

/**
 * The demo developer's AI Fluency file (invented), only for `/me`, like `DEMO_ME_ACTIVITY`: never in team views, so the
 * demo's team numbers don't change (B5a, Q2 F9). Shows the AI Fluency card as a real file fills it.
 */
export const DEMO_ME_FLUENCY: readonly FluencySummary[] = [{
  fileName: "fluency-demo-laptop.json", machine: "Work laptop (invented)", importedAt: "2026-11-28T09:00:00.000Z", format: "cli-fluency",
  generatedAt: "2026-11-28T08:30:00.000Z", overallStage: 2, overallLabel: "Explorer",
  categories: [
    { qid: "f1", name: "Prompt engineering", stage: 3, evidence: [], tips: [] },
    { qid: "f2", name: "Context engineering", stage: 2, evidence: [], tips: [{ text: "Add a copilot-instructions.md so every session starts with your conventions.", links: [] }] },
    { qid: "f3", name: "Agentic work", stage: 2, evidence: [], tips: [{ text: "Hand one small, well-described issue to the coding agent this week.", links: [] }] },
    { qid: "f4", name: "Tool usage", stage: 2, evidence: [], tips: [] },
    { qid: "f5", name: "Customisation", stage: 1, evidence: [], tips: [] },
    { qid: "f6", name: "Workflow integration", stage: 2, evidence: [], tips: [] },
  ],
}];
