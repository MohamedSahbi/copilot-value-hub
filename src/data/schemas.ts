// zod schemas for every file the hub reads (ADR-0027).
// Parsers are tolerant: unknown fields are dropped, bad items are skipped and counted with a reason,
// and only an unknown major version of our own files is refused.
import { z } from "zod";
import { NOTE_MAX, ROLES, type Response } from "@/data/assessment";
import { isFloor, type Floor } from "@/data/floors";
import type { FluencySummary } from "@/data/fluency";
import { COST_KEYS, stampTime, type Costs, type TeamCosts } from "@/data/costs";
import { SURFACES, isDay } from "@/data/canonical";
import { emailKey } from "@/data/matching";
import { CHECK_IDS, QUADRANTS, STAGE_NAMES, isAnswer, mergeChecks, type QuadrantId } from "@/data/self-check";

// Our CSP allows no eval (ADR-0028). Without this, zod probes `new Function` once and Firefox reports the blocked
// probe as an error in the console. Parsing works the same, without the compiled fast path.
z.config({ jitless: true });

/** What a parser left out, and why. Shown to the person who loaded the file. */
export type Skipped = Record<string, number>;

export function addSkip(s: Skipped, reason: string, n = 1): Skipped {
  s[reason] = (s[reason] ?? 0) + n;
  return s;
}

export function skippedCount(s: Skipped): number {
  return Object.values(s).reduce((a, b) => a + b, 0);
}

/** "3 lines skipped: 2 not JSON, 1 without a login". Empty when nothing was skipped. */
export function describeSkipped(s: Skipped, unit: string): string {
  const total = skippedCount(s);
  if (!total) return "";
  const parts = Object.entries(s).sort((a, b) => b[1] - a[1]).map(([reason, n]) => `${n} ${reason}`);
  return `${total} ${unit}${total === 1 ? "" : "s"} skipped: ${parts.join(", ")}`;
}

// ---------- Building blocks ----------
const text = (max: number) => z.string().transform((s) => s.slice(0, max));
const optText = (max: number) => z.string().transform((s) => s.slice(0, max)).optional().catch(undefined);
const count = z.number().finite().nonnegative();
const optCount = count.optional().catch(undefined);
const stage = z.number().int().min(1).max(4);
const httpsUrl = z.string().max(300).refine((u) => /^https:\/\/[^\s]+$/.test(u), "https only");

/** Answers keep only string or list-of-string values; anything else is dropped. */
const answers = z.record(z.string(), z.unknown()).transform((o) => {
  const out: Record<string, string | string[]> = {};
  for (const [k, v] of Object.entries(o)) {
    if (k.length > 40) continue;
    if (typeof v === "string") out[k] = v.slice(0, 2000);
    else if (Array.isArray(v) && v.every((x) => typeof x === "string")) out[k] = v.slice(0, 20).map((x) => x.slice(0, 200));
  }
  return out;
});

// ---------- AI Fluency summary, as stored in a profile ----------
const fluencyTip = z.object({
  text: text(400),
  links: z.array(z.object({ label: text(80), url: httpsUrl })).catch([]).transform((l) => l.slice(0, 4)),
});
const fluencyCategory = z.object({
  qid: z.string().regex(/^f[1-6]$/),
  name: text(80),
  stage,
  evidence: z.array(text(300)).catch([]).transform((l) => l.slice(0, 8)),
  tips: z.array(fluencyTip).catch([]).transform((l) => l.slice(0, 4)),
});
const numberMap = z.record(z.string().max(60), count).optional().catch(undefined);
const fluencySignals = z.object({
  sessions: optCount, activeHours: optCount, avgTurns: optCount, multiTurnPct: optCount, surfaces: numberMap,
  autonomousTurns: optCount, supervisedTurns: optCount, planTurns: optCount, delegationSessions: optCount,
  toolCalls: optCount, distinctTools: optCount, toolFailPct: optCount, mcpCalls: optCount, mcpServers: optCount, mcpFailPct: optCount,
  contextRefs: optCount, instructionRefs: optCount, models: z.array(text(60)).max(30).optional().catch(undefined),
  avgModelsPerSession: optCount, switchPct: optCount, autoPct: optCount,
  modelStyle: z.enum(["Model loyalist", "Mixed", "Model explorer"]).optional().catch(undefined),
  costMix: z.object({ low: count, medium: count, high: count, unknown: count }).optional().catch(undefined),
  premiumRequests: optCount, multiFileEditSessions: optCount, avgFilesPerEditSession: optCount, oneShotEditPct: optCount,
  editTurns: optCount, userCorrections: optCount, sessionsWithUserCorrections: optCount, toolErrors: optCount,
  skillCalls: optCount, skills: z.array(text(60)).max(30).optional().catch(undefined), workMix: numberMap,
  reposWorked: optCount, reposCustomized: optCount,
});
export const FluencySummarySchema = z.object({
  fileName: text(120),
  machine: z.string().transform((s) => s.trim().slice(0, 40)).optional().catch(undefined).transform((m) => m || undefined),
  importedAt: text(40),
  format: z.literal("cli-fluency").optional().catch(undefined),
  generatedAt: optText(40),
  overallStage: stage.optional().catch(undefined),
  overallLabel: optText(60),
  categories: z.array(fluencyCategory).max(6).optional().catch(undefined),
  signals: fluencySignals.optional().catch(undefined),
  values: z.array(z.object({ key: text(80), value: z.union([z.number().finite(), text(40)]) })).max(24).optional().catch(undefined),
}).refine((f) => !!f.categories || !!f.values, "no fluency data");

// ---------- Profile (one person's self-assessment) ----------
export const MAX_MACHINES = 5;
export const ContextNoteSchema = z.object({
  about: z.enum(["self-assessment", "fluency", "usage"]),
  text: z.string().transform((s) => s.trim().slice(0, NOTE_MAX)),
});
export const CircleSnapshotSchema = z.object({
  name: z.string().transform((s) => s.trim().slice(0, 60)).pipe(z.string().min(1)),
  visibility: z.enum(["team", "person"]),
  // Files saved before ADR-0044 without a value were shared when every team was shown: 1 raises nothing.
  minTeam: z.number().refine(isFloor).transform((n) => n as Floor).catch(1 as Floor),
});
/** The most results a profile file keeps: about four years at one a month. */
export const MAX_CHECKS = 50;
export const SelfCheckSchema = z.object({
  date: z.string().refine(isDay),
  answers: z.record(z.string(), z.unknown()).transform((o) => {
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(o)) if (CHECK_IDS.has(k) && isAnswer(v)) out[k] = v;
    return out;
  }),
});
export const ResponseSchema = z.object({
  id: z.string().min(1).max(80),
  submittedAt: z.string().max(40),
  name: text(120).catch(""),
  handle: z.string().trim().max(60).optional().catch(undefined).transform((h) => h || undefined),
  // A work email that isn't one is dropped, never kept as typed (ADR-0045).
  email: z.unknown().optional().transform((e) => emailKey(e) || undefined),
  role: z.enum(ROLES),
  department: text(80).catch("Unassigned").transform((d) => d.trim() || "Unassigned"),
  team: z.string().trim().min(1).max(80),
  seniority: text(40).catch(""),
  environment: text(60).catch(""),
  answers,
  // Version 1 files hold one export; version 2 a list, one per machine (ADR-0005).
  fluency: z.unknown().optional().transform((x) => {
    if (x === undefined || x === null) return undefined;
    const list = (Array.isArray(x) ? x : [x]).slice(0, MAX_MACHINES).flatMap((f) => { const r = FluencySummarySchema.safeParse(f); return r.success ? [r.data] : []; });
    return list.length ? list : undefined;
  }),
  notes: z.array(z.unknown()).optional().catch(undefined).transform((l) => {
    const notes = (l ?? []).flatMap((n) => { const r = ContextNoteSchema.safeParse(n); return r.success && r.data.text ? [r.data] : []; });
    // One note per subject: the last one wins.
    const one = [...new Map(notes.map((n) => [n.about, n])).values()];
    return one.length ? one : undefined;
  }),
  tipMarks: z.record(z.string(), z.unknown()).optional().catch(undefined).transform((m) => {
    if (!m) return undefined;
    const out: Record<string, "done" | "skip"> = {};
    for (const [k, v] of Object.entries(m).slice(0, 200)) if (k.length <= 60 && (v === "done" || v === "skip")) out[k] = v;
    return Object.keys(out).length ? out : undefined;
  }),
  // Results on "Where am I with AI?": a day and answers 0 to 4 to known questions. Anything else is dropped.
  checks: z.array(z.unknown()).optional().catch(undefined).transform((l) => {
    // Read every entry first, then keep the newest: bad entries never push good ones out (PR #52 review).
    const list = (l ?? []).slice(0, MAX_CHECKS * 4).flatMap((c) => { const r = SelfCheckSchema.safeParse(c); return r.success && Object.keys(r.data.answers).length ? [r.data] : []; });
    return list.length ? mergeChecks(list).slice(-MAX_CHECKS) : undefined;
  }),
  // A private phase goal (D-10): a phase from 1 to 4 and the day it was set. Anything else is dropped.
  phaseGoal: z.object({ phase: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]), set: z.string().refine(isDay) }).optional().catch(undefined),
  // The result shared with the lead (B3c): a day, a known result and a known stage. Anything else is dropped.
  sharedResult: z.object({
    date: z.string().refine(isDay),
    quadrant: z.string().refine((q): q is QuadrantId => Object.hasOwn(QUADRANTS, q)).transform((q) => q as QuadrantId),
    stage: z.string().refine((x) => STAGE_NAMES.includes(x)).nullable().catch(null),
  }).optional().catch(undefined),
  sharedWith: CircleSnapshotSchema.optional().catch(undefined),
  bank: z.number().int().min(1).max(99).optional().catch(undefined),
});

// Build-time check: what the schemas return must fit the app's types, so a field added to one fails the build.
type Fits<A, B> = A extends B ? true : never;
export const RESPONSE_FITS: Fits<z.output<typeof ResponseSchema>, Response> = true;
export const FLUENCY_FITS: Fits<z.output<typeof FluencySummarySchema>, FluencySummary> = true;

/** Why a profile was left out, in words for the person loading the file. */
export function profileProblem(x: unknown): string {
  const o = x && typeof x === "object" ? (x as Record<string, unknown>) : null;
  if (!o) return "not a profile";
  if (!ROLES.includes(o.role as Response["role"])) return "unknown role";
  if (typeof o.team !== "string" || !o.team.trim()) return "no team";
  return "missing fields";
}

export function parseResponse(x: unknown): { ok: true; value: Response } | { ok: false; reason: string } {
  const r = ResponseSchema.safeParse(x);
  return r.success ? { ok: true, value: r.data as Response } : { ok: false, reason: profileProblem(x) };
}

export function parseFluencySummary(x: unknown): FluencySummary | undefined {
  const r = FluencySummarySchema.safeParse(x);
  return r.success ? (r.data as FluencySummary) : undefined;
}

// ---------- Usage metrics (summary per user, as kept in team packs) ----------
export const UserMetricSchema = z.object({
  login: z.string().trim().min(1).max(60),
  days: count,
  activeDays: count,
  interactions: count.optional().catch(undefined),
  generations: count.optional().catch(undefined),
  acceptances: count.optional().catch(undefined),
  usedAgent: z.boolean().catch(false),
  usedChat: z.boolean().catch(false),
  lastDay: z.string().max(40).catch(""),
  firstDay: z.string().max(40).optional().catch(undefined),
  // Step 4 (metric definitions): left out when the export has no such field, so "missing" is never read as 0.
  credits: z.number().finite().min(0).optional().catch(undefined),
  locAdded: count.optional().catch(undefined),
  locSuggested: count.optional().catch(undefined),
  agentDays: count.optional().catch(undefined),
  usedCli: z.boolean().optional().catch(undefined),
  usedCloudAgent: z.boolean().optional().catch(undefined),
  usedCodeReview: z.boolean().optional().catch(undefined),
  skills: count.optional().catch(undefined),
  mcpServers: count.optional().catch(undefined),
  customAgents: count.optional().catch(undefined),
});

/** The lead's manual pairing of a usage-export login with a profile handle (ADR-0021). */
export const HandleLinkSchema = z.object({ login: z.string().trim().min(1).max(60), handle: z.string().trim().min(1).max(60) });

// ---------- Canonical rows and scopes in the team pack (A0, ADR-0039, ADR-0042) ----------
const dayField = z.string().refine(isDay);
const keyField = z.string().trim().min(1).max(120);
export const ToolActivityDaySchema = z.object({
  person_key: keyField.transform((s) => s.toLowerCase()),
  tool: z.string().regex(/^[a-z0-9-]{1,40}$/),
  date: dayField,
  surfaces: z.array(z.enum(SURFACES)).max(SURFACES.length).transform((a) => [...new Set(a)]),
  credits_used: z.number().finite().min(0).nullable().catch(null),
  vendor_phase: z.string().max(40).nullable().catch(null),
});

const countField = z.number().int().min(0).max(1e7).nullable().catch(null);
const minutesField = z.number().finite().min(0).max(1e7).nullable().catch(null);
export const RepoActivityDaySchema = z.object({
  repo_key: z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{1,100}\/[a-z0-9._-]{1,100}$/),
  tool: z.string().regex(/^[a-z0-9-]{1,40}$/),
  date: dayField,
  prs_merged: countField,
  prs_merged_ai_authored: countField,
  prs_merged_ai_reviewed: countField,
  prs_created_by_agent: countField,
  min_to_merge_median: minutesField,
  min_ready_to_first_review_median: minutesField,
  min_ready_to_first_review_p90: minutesField,
  review_prs: countField,
});

const BaselineSchema = z.object({
  start: dayField,
  end: dayField,
  setOn: z.string().max(40),
  values: z.record(z.string().max(40), z.number().finite().nullable()).refine((v) => Object.keys(v).length <= 50),
});

export const ScopeSchema = z.object({
  id: z.string().trim().min(1).max(120),
  kind: z.enum(["team", "project", "department"]),
  name: z.string().trim().min(1).max(80),
  // A project's roster entry can hold a handle and a work email, separated by a space (B4).
  members: z.array(z.string().trim().min(1).max(180)).max(500).catch([]),
  repos: z.array(z.string().trim().min(1).max(310)).max(500).catch([]),
  parent: z.string().max(120).optional().catch(undefined),
  baseline: BaselineSchema.optional().catch(undefined),
});

// ---------- Usage metrics NDJSON: one line per user per day, from GitHub ----------
const loginField = z.string().trim().min(1).max(60);
export const NdjsonLineSchema = z.looseObject({
  user_login: loginField.optional().catch(undefined),
  login: loginField.optional().catch(undefined),
  user: z.union([loginField, z.looseObject({ login: loginField.optional().catch(undefined) })]).optional().catch(undefined),
  day: z.string().max(40).optional().catch(undefined),
});

export function ndjsonLogin(line: z.infer<typeof NdjsonLineSchema>): string {
  const u = line.user;
  return line.user_login ?? line.login ?? (typeof u === "string" ? u : u?.login) ?? "";
}

// ---------- AI Engineering Fluency CLI export (`fluency --json`) ----------
export const CliFluencySchema = z.looseObject({
  categories: z.array(z.unknown()),
  overallStage: z.number().optional().catch(undefined),
  overallLabel: z.string().optional().catch(undefined),
  lastUpdated: z.string().optional().catch(undefined),
  period: z.record(z.string(), z.unknown()).optional().catch(undefined),
});
export const CliFluencyCategorySchema = z.looseObject({
  category: z.string().min(1).max(120),
  stage: z.number().finite(),
  evidence: z.array(z.unknown()).optional().catch(undefined),
  tips: z.array(z.unknown()).optional().catch(undefined),
});

// ---------- Our own files: profile file and team pack ----------
/** The version this hub writes, and the oldest it still reads. */
export const CURRENT_MAJOR = 2;
export const OLDEST_MAJOR = 1;
const schemaTag = (kind: "profile" | "teampack") => z.string().regex(new RegExp(`^cvh\\.${kind}/\\d+(\\.\\d+)?$`));

export const ProfileFileSchema = z.looseObject({
  schema: schemaTag("profile"),
  exportedAt: z.string().optional().catch(undefined),
  /** Version 2: the Circle and view the member saw when they saved the file. */
  circle: CircleSnapshotSchema.optional().catch(undefined),
  profile: z.unknown().optional(),
});

export const TeamPackSchema = z.looseObject({
  schema: schemaTag("teampack"),
  createdAt: z.string().optional().catch(undefined),
  settings: z.unknown().optional(),
  profiles: z.array(z.unknown()).catch([]),
  metrics: z.array(z.unknown()).catch([]),
  handleLinks: z.array(z.unknown()).catch([]),
  costs: z.unknown().optional(),
  // A0: canonical usage days, scopes with their baselines, and the Circle's secret (ADR-0045).
  activity: z.array(z.unknown()).catch([]),
  repoActivity: z.array(z.unknown()).catch([]),
  scopes: z.array(z.unknown()).catch([]),
  secret: z.unknown().optional(),
  // B3a: value stories (OC-06), read by `parseStories`.
  stories: z.unknown().optional(),
  // B3b: delivery rows, read like the delivery file.
  delivery: z.array(z.unknown()).catch([]),
});

/** The major version in a `cvh.<kind>/<major>[.<minor>]` tag. */
export function majorOf(schema: string): number {
  return Number(schema.split("/")[1]?.split(".")[0]);
}

// ---------- Typed costs (step 4b, decisions 57 and 58): in the team pack only ----------
const costNumber = z.number().finite().min(0).max(1e9).optional().catch(undefined);
const TeamCostsSchema = z.object({
  ...(Object.fromEntries(COST_KEYS.map((k) => [k, costNumber])) as Record<(typeof COST_KEYS)[number], typeof costNumber>),
  hourlyBand: costNumber,
});

/** Reads the costs block of a team pack. Unknown keys and bad numbers are dropped; at most 100 teams. */
export function parseCosts(x: unknown): Costs {
  if (!x || typeof x !== "object" || Array.isArray(x)) return { currency: "", teams: {} };
  const o = x as Record<string, unknown>;
  const currency = typeof o.currency === "string" ? o.currency.trim().slice(0, 8) : "";
  const entries: [string, TeamCosts][] = [];
  if (o.teams && typeof o.teams === "object" && !Array.isArray(o.teams)) {
    for (const [team, v] of Object.entries(o.teams as Record<string, unknown>).slice(0, 100)) {
      const r = TeamCostsSchema.safeParse(v);
      if (!r.success || team.length > 80 || !team.trim()) continue;
      const clean = Object.fromEntries(Object.entries(r.data).filter(([, n]) => n !== undefined)) as TeamCosts;
      entries.push([team, clean]);
    }
  }
  const updated: [string, string][] = [];
  if (o.updated && typeof o.updated === "object" && !Array.isArray(o.updated)) {
    for (const [team, at] of Object.entries(o.updated as Record<string, unknown>).slice(0, 100)) {
      if (typeof at === "string" && at.length <= 40 && stampTime(at) !== undefined && entries.some(([t]) => t === team)) updated.push([team, at]);
    }
  }
  // The share of saved time that becomes delivered work (decision 201): a number above 0, up to 1.
  const share = typeof o.share === "number" && Number.isFinite(o.share) && o.share > 0 && o.share <= 1 ? o.share : undefined;
  return { currency, teams: Object.fromEntries(entries), ...(updated.length ? { updated: Object.fromEntries(updated) } : {}), ...(share !== undefined ? { share } : {}) };
}
