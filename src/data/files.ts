// File formats: profile files, team packs, AI Fluency exports and GitHub usage-metrics NDJSON.
import { isCliFluency, parseCliFluency } from "@/data/fluency";
import { fromRow, normalizeSettings, type CircleSnapshot, type FluencySummary, type HubSettings, type Response } from "@/data/assessment";
import { handleKey, withoutMatchKey, type HandleLink } from "@/data/matching";
import {
  HandleLinkSchema, NdjsonLineSchema, ProfileFileSchema, CURRENT_MAJOR, OLDEST_MAJOR, TeamPackSchema, UserMetricSchema,
  addSkip, majorOf, ndjsonLogin, parseResponse, type Skipped,
} from "@/data/schemas";

/** Largest profile, team pack, CSV or Fluency file read, in MB. Usage exports can be bigger (streamed). */
export const MAX_FILE_MB = 20;
export const MAX_USAGE_MB = 500;
/** True when the file is over the limit, so it is not read at all. */
export function tooBig(file: { size: number }, mb = MAX_FILE_MB): boolean {
  return file.size > mb * 1024 * 1024;
}

export const PROFILE_SCHEMA = "cvh.profile/2";
export const TEAMPACK_SCHEMA = "cvh.teampack/2";

// ---------- Usage metrics ----------
export interface UserMetric {
  login: string;
  days: number;
  activeDays: number;
  interactions: number;
  generations: number;
  acceptances: number;
  usedAgent: boolean;
  usedChat: boolean;
  lastDay: string;
  /** Set by `matchUsage`: the profile handle this row belongs to. Never saved. */
  matchKey?: string;
}

export function isUserMetric(x: unknown): x is UserMetric {
  return UserMetricSchema.safeParse(x).success;
}

export interface NdjsonLine { login: string; raw: string; obj: Record<string, unknown> }

export function loginOf(obj: Record<string, unknown>): string {
  const r = NdjsonLineSchema.safeParse(obj);
  return r.success ? ndjsonLogin(r.data) : "";
}

/** Reads one NDJSON line. Returns the line, or the reason it was skipped. Blank lines return null. */
export function readNdjsonLine(raw: string): NdjsonLine | { skip: string } | null {
  const t = raw.trim();
  if (!t) return null;
  let obj: unknown;
  try { obj = JSON.parse(t); } catch { return { skip: "not JSON" }; }
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return { skip: "not a JSON object" };
  const r = NdjsonLineSchema.safeParse(obj);
  const login = r.success ? ndjsonLogin(r.data) : "";
  if (!login) return { skip: "without a login" };
  return { login, raw: t, obj: obj as Record<string, unknown> };
}

export function parseNdjson(text: string): { lines: NdjsonLine[]; skipped: Skipped } {
  const lines: NdjsonLine[] = [];
  const skipped: Skipped = {};
  for (const raw of text.split(/\r?\n/)) {
    const res = readNdjsonLine(raw);
    if (!res) continue;
    if ("skip" in res) addSkip(skipped, res.skip); else lines.push(res);
  }
  return { lines, skipped };
}

/** Streams a large NDJSON file line by line, so the whole text is never held as one string (ADR-0027). */
export async function parseNdjsonStream(stream: ReadableStream<Uint8Array>): Promise<{ lines: NdjsonLine[]; skipped: Skipped }> {
  const lines: NdjsonLine[] = [];
  const skipped: Skipped = {};
  const take = (raw: string) => {
    const res = readNdjsonLine(raw);
    if (!res) return;
    if ("skip" in res) addSkip(skipped, res.skip); else lines.push(res);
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
  return { lines, skipped };
}

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);

export function summarizeMetrics(lines: NdjsonLine[]): UserMetric[] {
  const map = new Map<string, UserMetric & { dayset: Set<string>; activeSet: Set<string> }>();
  lines.forEach((l, i) => {
    const key = l.login.toLowerCase();
    let m = map.get(key);
    if (!m) {
      m = { login: l.login, days: 0, activeDays: 0, interactions: 0, generations: 0, acceptances: 0, usedAgent: false, usedChat: false, lastDay: "", dayset: new Set(), activeSet: new Set() };
      map.set(key, m);
    }
    const day = typeof l.obj.day === "string" ? l.obj.day : `row-${i}`;
    const interactions = num(l.obj.user_initiated_interaction_count);
    const generations = num(l.obj.code_generation_activity_count);
    const acceptances = num(l.obj.code_acceptance_activity_count);
    m.dayset.add(day);
    m.interactions += interactions;
    m.generations += generations;
    m.acceptances += acceptances;
    if (l.obj.used_agent === true) m.usedAgent = true;
    if (l.obj.used_chat === true) m.usedChat = true;
    if (interactions + generations + acceptances > 0 || l.obj.used_agent === true || l.obj.used_chat === true) m.activeSet.add(day);
    if (typeof l.obj.day === "string" && l.obj.day > m.lastDay) m.lastDay = l.obj.day;
  });
  return [...map.values()].map(({ dayset, activeSet, ...m }) => ({ ...m, days: dayset.size, activeDays: activeSet.size }));
}

/**
 * The usage row for a profile handle. Rows that were matched (see `matchUsage`) carry the
 * profile's handle key in `matchKey`; others match on the lowercased login.
 */
export function metricFor(metrics: UserMetric[], handle?: string): UserMetric | undefined {
  const h = handleKey(handle);
  if (!h) return undefined;
  return metrics.find((m) => (m.matchKey ?? handleKey(m.login)) === h);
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

/** A profile as it goes into a team pack: the developer's tip ticks are their own and stay out (ADR-0022). */
export function forTeamPack(r: Response): Response {
  const { tipMarks: _marks, ...rest } = r;
  void _marks;
  return rest;
}

export function teamPack(records: Response[], metrics: UserMetric[], settings: HubSettings, handleLinks: HandleLink[] = []) {
  return {
    schema: TEAMPACK_SCHEMA, createdAt: new Date().toISOString(), settings, profiles: records.map(forTeamPack),
    metrics: metrics.map(withoutMatchKey), handleLinks,
  };
}

export interface ParsedImport {
  profiles: Response[];
  metrics?: UserMetric[];
  settings?: HubSettings;
  handleLinks?: HandleLink[];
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
      if (r.ok) profiles.push(r.value); else addSkip(skipped, `profile: ${r.reason}`);
    }
    const metrics: UserMetric[] = [];
    for (const m of pack.data.metrics) {
      const r = UserMetricSchema.safeParse(m);
      if (r.success) metrics.push(r.data); else addSkip(skipped, "usage row without a login or day counts");
    }
    const handleLinks = pack.data.handleLinks.flatMap((l) => { const r = HandleLinkSchema.safeParse(l); return r.success ? [r.data] : []; });
    return { profiles, metrics, settings: normalizeSettings(pack.data.settings), handleLinks, skipped };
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
