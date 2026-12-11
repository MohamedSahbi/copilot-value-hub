// File formats: profile files, team packs, AI Fluency exports and GitHub usage-metrics NDJSON.
import { isCliFluency, parseCliFluency } from "@/data/fluency-cli";
import { MAX_FILE_MB, MAX_USAGE_MB, metricFor, tooBig, type UserMetric } from "@/data/usage";
import { parseStories, type ValueStory } from "@/data/stories";
// Re-exported so older imports keep working; light modules import from "@/data/usage" to keep zod out of the first load.
export { MAX_FILE_MB, MAX_USAGE_MB, metricFor, tooBig, type UserMetric };
import { fromRow, normalizeSettings, type CircleSnapshot, type FluencySummary, type HubSettings, type Response } from "@/data/assessment";
import { forSaving, type HandleLink } from "@/data/matching";
import { usedFeature } from "@/data/adapters/github-copilot";
import { isRepoRecord } from "@/data/adapters/github-repos";
import { membersForPack } from "@/data/roster";
import { stampTime, type Costs } from "@/data/costs";
import type { DeliveryRecord, RepoActivityDay, ToolActivityDay } from "@/data/canonical";
import { deliveryAdapter } from "@/data/delivery";
import { cleanSecret } from "@/data/circle-code";
import type { Scope } from "@/data/scope";
import {
  HandleLinkSchema, NdjsonLineSchema, RepoActivityDaySchema, ScopeSchema, ToolActivityDaySchema, ProfileFileSchema, CURRENT_MAJOR, OLDEST_MAJOR, TeamPackSchema, UserMetricSchema,
  addSkip, majorOf, ndjsonLogin, parseCosts, parseResponse, type Skipped,
} from "@/data/schemas";

export const PROFILE_SCHEMA = "cvh.profile/2";
export const TEAMPACK_SCHEMA = "cvh.teampack/2";

// ---------- Usage metrics ----------
export function isUserMetric(x: unknown): x is UserMetric {
  return UserMetricSchema.safeParse(x).success;
}

export interface NdjsonLine { login: string; raw: string; obj: Record<string, unknown> }

export function loginOf(obj: Record<string, unknown>): string {
  const r = NdjsonLineSchema.safeParse(obj);
  return r.success ? ndjsonLogin(r.data) : "";
}

/** Reads one NDJSON line. Returns the line, or the reason it was skipped. Blank lines return null. */
export function readNdjsonLine(raw: string): NdjsonLine | { repo: Record<string, unknown> } | { skip: string } | null {
  const t = raw.trim();
  if (!t) return null;
  let obj: unknown;
  try { obj = JSON.parse(t); } catch { return { skip: "not JSON" }; }
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return { skip: "not a JSON object" };
  // A line of the repository-level report names a repository, not a person (B4).
  if (isRepoRecord(obj as Record<string, unknown>)) return { repo: obj as Record<string, unknown> };
  const r = NdjsonLineSchema.safeParse(obj);
  const login = r.success ? ndjsonLogin(r.data) : "";
  if (!login) return { skip: "without a login" };
  return { login, raw: t, obj: obj as Record<string, unknown> };
}

/** The lines of a usage export: one per user and day, and the repository-level report's lines apart (`repos`). */
export interface NdjsonParsed { lines: NdjsonLine[]; repos: Record<string, unknown>[]; skipped: Skipped }

export function parseNdjson(text: string): NdjsonParsed {
  const lines: NdjsonLine[] = [];
  const repos: Record<string, unknown>[] = [];
  const skipped: Skipped = {};
  for (const raw of text.split(/\r?\n/)) {
    const res = readNdjsonLine(raw);
    if (!res) continue;
    if ("skip" in res) addSkip(skipped, res.skip); else if ("repo" in res) repos.push(res.repo); else lines.push(res);
  }
  return { lines, repos, skipped };
}

/** Streams a large NDJSON file line by line, so the whole text is never held as one string (ADR-0027). */
export async function parseNdjsonStream(stream: ReadableStream<Uint8Array>): Promise<NdjsonParsed> {
  const lines: NdjsonLine[] = [];
  const repos: Record<string, unknown>[] = [];
  const skipped: Skipped = {};
  const take = (raw: string) => {
    const res = readNdjsonLine(raw);
    if (!res) return;
    if ("skip" in res) addSkip(skipped, res.skip); else if ("repo" in res) repos.push(res.repo); else lines.push(res);
  };
  const reader = stream.pipeThrough(new TextDecoderStream()).getReader();
  let rest = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    const parts = (rest + value).split(/\r?\n/);
    rest = parts.pop() ?? "";
    parts.forEach(take);
  }
  take(rest);
  return { lines, repos, skipped };
}

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const has = (v: unknown) => typeof v === "number" && Number.isFinite(v);

type Acc = UserMetric & { dayset: Set<string>; activeSet: Set<string>; agentSet: Set<string>; agentKnown: boolean };
// Summed only over days that have the field; a person with none of it has no value, never 0.
const SUMS = [["interactions", "user_initiated_interaction_count"], ["generations", "code_generation_activity_count"], ["acceptances", "code_acceptance_activity_count"], ["credits", "ai_credits_used"], ["locAdded", "loc_added_sum"], ["locSuggested", "loc_suggested_to_add_sum"]] as const;
const MAXES = [["skills", "distinct_skill_use_count"], ["mcpServers", "distinct_mcp_use_count"], ["customAgents", "distinct_custom_agent_use_count"]] as const;
const FLAGS = [["usedCli", ["used_cli"]], ["usedCloudAgent", ["used_copilot_cloud_agent", "used_copilot_coding_agent"]], ["usedCodeReview", ["used_copilot_code_review_active"]]] as const;

/** One row per person from daily lines. Definitions: docs/metric-definitions.md, "Usage export". */
export function summarizeMetrics(lines: NdjsonLine[]): UserMetric[] {
  const map = new Map<string, Acc>();
  lines.forEach((l, i) => {
    const key = l.login.toLowerCase();
    let m = map.get(key);
    if (!m) {
      m = { login: l.login, days: 0, activeDays: 0, usedAgent: false, usedChat: false, lastDay: "", dayset: new Set(), activeSet: new Set(), agentSet: new Set(), agentKnown: false };
      map.set(key, m);
    }
    const o = l.obj;
    const day = typeof o.day === "string" ? o.day : `row-${i}`;
    const interactions = num(o.user_initiated_interaction_count);
    const generations = num(o.code_generation_activity_count);
    const acceptances = num(o.code_acceptance_activity_count);
    m.dayset.add(day);
    if (o.used_chat === true) m.usedChat = true;
    for (const [k, f] of SUMS) if (has(o[f])) m[k] = (m[k] ?? 0) + Math.max(0, o[f] as number);
    for (const [k, f] of MAXES) if (has(o[f])) m[k] = Math.max(m[k] ?? 0, o[f] as number);
    for (const [k, fs] of FLAGS) for (const f of fs) if (typeof o[f] === "boolean") m[k] = m[k] === true || o[f] === true;
    // Agent work is agent edits written to files or the cloud agent. Agent mode in the chat panel (`used_agent`) is
    // chat, as in the phases (ADR-0047); it still makes the day active.
    const edits = usedFeature(o, "agent_edit");
    const agent = edits === true || o.used_copilot_cloud_agent === true || o.used_copilot_coding_agent === true;
    if (agent) { m.agentSet.add(day); m.usedAgent = true; }
    if (edits !== null || ["used_copilot_cloud_agent", "used_copilot_coding_agent"].some((f) => typeof o[f] === "boolean")) m.agentKnown = true;
    if (interactions + generations + acceptances > 0 || agent || o.used_agent === true || o.used_chat === true || o.used_cli === true || o.used_copilot_app === true) m.activeSet.add(day);
    if (typeof o.day === "string" && o.day > m.lastDay) m.lastDay = o.day;
    if (typeof o.day === "string" && (!m.firstDay || o.day < m.firstDay)) m.firstDay = o.day;
  });
  return [...map.values()].map(({ dayset, activeSet, agentSet, agentKnown, ...m }) => {
    const out: UserMetric = { ...m, days: dayset.size, activeDays: activeSet.size };
    if (out.credits !== undefined) out.credits = Math.round(out.credits * 100) / 100;
    if (agentKnown) out.agentDays = agentSet.size;
    return out;
  });
}

export function parseHandles(text: string): string[] {
  return [...new Set(text.split(/[\s,;]+/).map((x) => x.trim().replace(/^@/, "")).filter(Boolean))];
}

// ---------- AI Engineering Fluency export ----------
// The `fluency --json` command output gets a dedicated reader (src/data/fluency.ts). Other JSON: keeps only numbers and fluency-stage labels; drops arrays and any key that may hold titles, paths, repo or session data.
const SENSITIVE = /title|path|file|folder|workspace|repo|project|session|message|content|text|name|url|uri|cwd|branch|email|user/i;
// Keys that look like paths, file names or free text are dropped too: they may carry repo or file names.
const SAFE_KEY = /^[A-Za-z][A-Za-z0-9_ -]{0,39}$/;
const STAGE = /^(skeptic|explorer|collaborator|strategist)$/i;

export function extractFluency(json: unknown, fileName: string): FluencySummary {
  if (isCliFluency(json)) return parseCliFluency(json, fileName);
  const values: FluencySummary["values"] = [];
  const walk = (node: unknown, path: string[], depth: number) => {
    if (values.length >= 24 || depth > 4 || !node || typeof node !== "object" || Array.isArray(node)) return;
    for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
      if (values.length >= 24) return;
      if (SENSITIVE.test(k) || !SAFE_KEY.test(k)) continue;
      const p = [...path, k];
      if (typeof v === "number" && Number.isFinite(v)) values.push({ key: p.join(" › "), value: Math.round(v * 100) / 100 });
      else if (typeof v === "string" && STAGE.test(v.trim())) values.push({ key: p.join(" › "), value: v.trim() });
      else if (v && typeof v === "object" && !Array.isArray(v)) walk(v, p, depth + 1);
    }
  };
  walk(json, [], 0);
  return { fileName, importedAt: new Date().toISOString(), values };
}

// ---------- Profile files and team packs ----------
/**
 * The developer's own file (ADR-0018). `circle` is the Circle and view they see while saving it;
 * it is kept so the lead can see what each person agreed to. Tip ticks stay in this file only.
 */
export function profileFile(r: Response, circle?: CircleSnapshot) {
  const { sharedWith: _shared, ...profile } = r;
  void _shared;
  return { schema: PROFILE_SCHEMA, exportedAt: new Date().toISOString(), ...(circle ? { circle } : {}), profile };
}

/**
 * A profile as it goes into a team pack: the developer's tip ticks (ADR-0022), their results on "Where am I with
 * AI?" (spec section 7: raw answers stay with the person) and their phase goal (D-10) are their own and stay out.
 * The result they ticked to share with their lead (`sharedResult`, B3c) stays in.
 */
export function forTeamPack(r: Response): Response {
  const { tipMarks: _marks, checks: _checks, phaseGoal: _goal, ...rest } = r;
  void _marks; void _checks; void _goal;
  return rest;
}

/** What A0 adds to the team pack the lead keeps: canonical usage days, scopes with baselines, the Circle's secret. */
export interface PackExtra { activity?: readonly ToolActivityDay[]; repoActivity?: readonly RepoActivityDay[]; scopes?: readonly Scope[]; secret?: string; stories?: readonly ValueStory[]; delivery?: readonly DeliveryRecord[] }

export function teamPack(records: Response[], metrics: UserMetric[], settings: HubSettings, handleLinks: HandleLink[] = [], costs?: Costs, extra: PackExtra = {}) {
  return {
    schema: TEAMPACK_SCHEMA, createdAt: new Date().toISOString(), settings: { ...settings, members: membersForPack(settings.members) }, profiles: records.map(forTeamPack),
    metrics: metrics.map(forSaving), handleLinks,
    // Typed costs live here and in memory only, never in browser storage (ADR-0022). While "Costs per team" is off,
    // no pack carries them, nor the share of saved time (ADR-0040).
    ...(settings.costs && costs && (costs.currency || Object.keys(costs.teams).length || costs.share !== undefined) ? { costs } : {}),
    ...(extra.activity?.length ? { activity: extra.activity } : {}),
    ...(extra.repoActivity?.length ? { repoActivity: extra.repoActivity } : {}),
    // Delivery rows (O1, B3b): team-week counts with no names, so a pack sent on carries the review and PR size numbers.
    ...(extra.delivery?.length ? { delivery: extra.delivery } : {}),
    ...(extra.scopes?.length ? { scopes: extra.scopes } : {}),
    // Value stories (OC-06, B3a): typed by leads, about teams, never people.
    ...(extra.stories?.length ? { stories: extra.stories } : {}),
    // The Circle's secret stays in the pack the lead keeps; a pack sent on will hold codes only (ADR-0045, B3).
    ...(extra.secret ? { secret: extra.secret } : {}),
  };
}

export interface ParsedImport {
  profiles: Response[];
  metrics?: UserMetric[];
  settings?: HubSettings;
  handleLinks?: HandleLink[];
  /** Typed costs from a team pack (step 4b), and when the pack was made. */
  costs?: Costs;
  createdAt?: string;
  /** Settings an older team pack does not hold. The current values are kept for these. */
  missingSettings?: (keyof HubSettings)[];
  /** Canonical usage days, scopes and the Circle's secret from a team pack (A0). */
  activity?: ToolActivityDay[];
  /** Repository days for projects (B4). */
  repoActivity?: RepoActivityDay[];
  scopes?: Scope[];
  secret?: string;
  /** Value stories (B3a). */
  stories?: ValueStory[];
  /** Delivery rows (B3b), checked as the delivery file is. */
  delivery?: DeliveryRecord[];
  /** Items left out, by reason. */
  skipped: Skipped;
  error?: string;
}

function versionError(schema: string, kind: string): string | null {
  const major = majorOf(schema);
  if (major >= OLDEST_MAJOR && major <= CURRENT_MAJOR) return null;
  return major > CURRENT_MAJOR
    ? `This ${kind} was made by a newer version (${schema}). Update the hub to open it.`
    : `This ${kind} has a version this hub doesn't know (${schema}).`;
}

/** Circle settings that an older team pack, or a copy sent on (B3b), may lack; loading it keeps the current values (ADR-0033). */
const KEEP_IF_MISSING = ["lead", "countLead", "costs", "members", "handleSuffix"] as const satisfies readonly (keyof HubSettings)[];

/** Copies one setting with its own type, so no cast is needed. */
function keepCurrent<K extends keyof HubSettings>(out: HubSettings, current: HubSettings, k: K): void {
  out[k] = current[k];
}

/** The settings to use after loading a team pack: the pack's, but the current value for each key it lacks. */
export function packSettings(pack: HubSettings, current: HubSettings, missing: readonly (keyof HubSettings)[] = []): HubSettings {
  const out: HubSettings = { ...pack };
  for (const k of missing) keepCurrent(out, current, k);
  return out;
}

export function parseHubJson(parsed: unknown, idPrefix: string): ParsedImport {
  const skipped: Skipped = {};
  const tag = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as { schema?: unknown }).schema : undefined;
  if (typeof tag === "string" && /^cvh\.(profile|teampack)\//.test(tag)) {
    const kind = tag.startsWith("cvh.profile/") ? "profile file" : "team pack";
    const err = versionError(tag, kind);
    if (err) return { profiles: [], skipped, error: err };
    if (!ProfileFileSchema.safeParse(parsed).success && !TeamPackSchema.safeParse(parsed).success) return { profiles: [], skipped, error: `The ${kind} is damaged and can't be read.` };
  }
  const profile = ProfileFileSchema.safeParse(parsed);
  if (profile.success) {
    const r = parseResponse(profile.data.profile);
    const circle = profile.data.circle;
    return r.ok ? { profiles: [circle ? { ...r.value, sharedWith: circle } : r.value], skipped } : { profiles: [], skipped, error: `The profile file is incomplete: ${r.reason}.` };
  }
  const pack = TeamPackSchema.safeParse(parsed);
  if (pack.success) {
    const profiles: Response[] = [];
    for (const p of pack.data.profiles) {
      const r = parseResponse(p);
      // Tip ticks are never part of a team pack (decision 51): drop them from hand-made ones too.
      if (r.ok) profiles.push(forTeamPack(r.value)); else addSkip(skipped, `profile: ${r.reason}`);
    }
    const metrics: UserMetric[] = [];
    for (const m of pack.data.metrics) {
      const r = UserMetricSchema.safeParse(m);
      if (r.success) metrics.push(r.data); else addSkip(skipped, "usage row without a login or day counts");
    }
    const handleLinks = pack.data.handleLinks.flatMap((l) => { const r = HandleLinkSchema.safeParse(l); return r.success ? [r.data] : []; });
    const activity: ToolActivityDay[] = [];
    for (const d of pack.data.activity) {
      const r = ToolActivityDaySchema.safeParse(d);
      if (r.success) activity.push(r.data); else addSkip(skipped, "usage day that can't be read");
    }
    const repoActivity: RepoActivityDay[] = [];
    for (const d of pack.data.repoActivity) {
      const r = RepoActivityDaySchema.safeParse(d);
      if (r.success) repoActivity.push(r.data); else addSkip(skipped, "repository day that can't be read");
    }
    const scopes: Scope[] = [];
    for (const x of pack.data.scopes) {
      const r = ScopeSchema.safeParse(x);
      if (r.success) scopes.push(r.data); else addSkip(skipped, "team or project that can't be read");
    }
    const secret = cleanSecret(pack.data.secret);
    const stories = parseStories(pack.data.stories);
    // Read as the delivery file is, so a hand-made pack gets the same checks.
    const asCells = (x: unknown): Record<string, string> => Object.fromEntries(Object.entries(x && typeof x === "object" ? x : {}).map(([k, v]) => [k, v === null || v === undefined ? "" : String(v)]));
    const delivery = pack.data.delivery.length ? deliveryAdapter.read(pack.data.delivery.map(asCells)).delivery ?? [] : [];
    const raw = pack.data.settings && typeof pack.data.settings === "object" ? pack.data.settings as Record<string, unknown> : {};
    const missingSettings = KEEP_IF_MISSING.filter((k) => !(k in raw));
    const costs = pack.data.costs === undefined ? undefined : parseCosts(pack.data.costs);
    // A pack with no settings (or an empty object, as in a hand-made costs-only pack) leaves the page's Circle settings alone.
    const settings = Object.keys(raw).length ? normalizeSettings(pack.data.settings) : undefined;
    return { profiles, metrics, ...(settings ? { settings, missingSettings } : {}), handleLinks, ...(costs ? { costs } : {}),
      ...(activity.length ? { activity } : {}), ...(repoActivity.length ? { repoActivity } : {}), ...(scopes.length ? { scopes } : {}), ...(secret ? { secret } : {}), ...(stories.length ? { stories } : {}), ...(delivery.length ? { delivery } : {}), ...(stampTime(pack.data.createdAt) !== undefined ? { createdAt: pack.data.createdAt } : {}), skipped };
  }
  const rows = Array.isArray(parsed) ? parsed : (parsed as { records?: unknown[] } | null)?.records ?? [];
  const profiles: Response[] = [];
  rows.forEach((row, i) => {
    const asProfile = parseResponse(row);
    if (asProfile.ok) { profiles.push(asProfile.value); return; }
    const fromCsv = row && typeof row === "object" ? parseResponse(fromRow(row as Record<string, unknown>, `${idPrefix}-${i}`)) : asProfile;
    if (fromCsv.ok) profiles.push(fromCsv.value); else addSkip(skipped, fromCsv.reason);
  });
  return { profiles, skipped };
}
