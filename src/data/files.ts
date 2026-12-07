// File formats: profile files, team packs, AI Fluency exports and GitHub usage-metrics NDJSON.
import { isCliFluency, parseCliFluency } from "@/data/fluency";
import { fromRow, isResponse, normalizeSettings, type FluencySummary, type HubSettings, type Response } from "@/data/assessment";

export const PROFILE_SCHEMA = "cvh.profile/1";
export const TEAMPACK_SCHEMA = "cvh.teampack/1";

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
}

export function isUserMetric(x: unknown): x is UserMetric {
  if (!x || typeof x !== "object") return false;
  const m = x as UserMetric;
  return typeof m.login === "string" && typeof m.days === "number" && typeof m.activeDays === "number";
}

export interface NdjsonLine { login: string; raw: string; obj: Record<string, unknown> }

export function loginOf(obj: Record<string, unknown>): string {
  const v = obj.user_login ?? obj.login ?? (obj.user && typeof obj.user === "object" ? (obj.user as Record<string, unknown>).login : obj.user);
  return typeof v === "string" ? v.trim() : "";
}

export function parseNdjson(text: string): { lines: NdjsonLine[]; skipped: number } {
  const lines: NdjsonLine[] = [];
  let skipped = 0;
  for (const raw of text.split(/\r?\n/)) {
    const t = raw.trim();
    if (!t) continue;
    try {
      const obj = JSON.parse(t);
      const login = obj && typeof obj === "object" ? loginOf(obj) : "";
      if (login) lines.push({ login, raw: t, obj }); else skipped++;
    } catch { skipped++; }
  }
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

export function metricFor(metrics: UserMetric[], handle?: string): UserMetric | undefined {
  if (!handle) return undefined;
  const h = handle.toLowerCase();
  return metrics.find((m) => m.login.toLowerCase() === h);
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
export function profileFile(r: Response) {
  return { schema: PROFILE_SCHEMA, exportedAt: new Date().toISOString(), profile: r };
}

export function teamPack(records: Response[], metrics: UserMetric[], settings: HubSettings) {
  return { schema: TEAMPACK_SCHEMA, createdAt: new Date().toISOString(), settings, profiles: records, metrics };
}

export interface ParsedImport {
  profiles: Response[];
  metrics?: UserMetric[];
  settings?: HubSettings;
  error?: string;
}

function schemaError(schema: string, kind: string): string | null {
  const [, version] = schema.split("/");
  return version === "1" ? null : `This ${kind} was made by a newer version (${schema}). Update the hub to open it.`;
}

export function parseHubJson(parsed: unknown, idPrefix: string): ParsedImport {
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
    const o = parsed as Record<string, unknown>;
    const schema = typeof o.schema === "string" ? o.schema : "";
    if (schema.startsWith("cvh.profile/")) {
      const err = schemaError(schema, "profile file");
      if (err) return { profiles: [], error: err };
      return isResponse(o.profile) ? { profiles: [o.profile] } : { profiles: [], error: "The profile file is incomplete." };
    }
    if (schema.startsWith("cvh.teampack/")) {
      const err = schemaError(schema, "team pack");
      if (err) return { profiles: [], error: err };
      const profiles = Array.isArray(o.profiles) ? o.profiles.filter(isResponse) : [];
      const metrics = Array.isArray(o.metrics) ? o.metrics.filter(isUserMetric) : [];
      return { profiles, metrics, settings: normalizeSettings(o.settings) };
    }
  }
  const rows = Array.isArray(parsed) ? parsed : (parsed as { records?: unknown[] } | null)?.records ?? [];
  const profiles = rows
    .map((row, i) => (isResponse(row) ? row : fromRow(row as Record<string, unknown>, `${idPrefix}-${i}`)))
    .filter((x): x is Response => !!x);
  return { profiles };
}
