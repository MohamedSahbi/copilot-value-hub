// AI Engineering Fluency summaries: types, stages, merging several machines. The file reader is in fluency-cli.ts.
export const FLUENCY_COMMAND = "npx -y @rajbos/ai-engineering-fluency fluency --json > fluency.json";
export const FLUENCY_NODE = "Node.js 22.14 or later";

export interface FluencyTip { text: string; links: { label: string; url: string }[] }
export interface FluencyCategory { qid: string; name: string; stage: number; evidence: string[]; tips: FluencyTip[] }
export type ModelStyle = "Model loyalist" | "Mixed" | "Model explorer";

export interface FluencySignals {
  sessions?: number;
  activeHours?: number;
  avgTurns?: number;
  multiTurnPct?: number;
  surfaces?: Record<string, number>;
  autonomousTurns?: number;
  supervisedTurns?: number;
  planTurns?: number;
  delegationSessions?: number;
  toolCalls?: number;
  distinctTools?: number;
  toolFailPct?: number;
  mcpCalls?: number;
  mcpServers?: number;
  mcpFailPct?: number;
  contextRefs?: number;
  instructionRefs?: number;
  models?: string[];
  avgModelsPerSession?: number;
  switchPct?: number;
  autoPct?: number;
  modelStyle?: ModelStyle;
  costMix?: { low: number; medium: number; high: number; unknown: number };
  premiumRequests?: number;
  multiFileEditSessions?: number;
  avgFilesPerEditSession?: number;
  oneShotEditPct?: number;
  editTurns?: number;
  userCorrections?: number;
  sessionsWithUserCorrections?: number;
  toolErrors?: number;
  skillCalls?: number;
  skills?: string[];
  workMix?: Record<string, number>;
  reposWorked?: number;
  reposCustomized?: number;
}

/** What is kept from an AI Fluency file. `values` is the older generic shape. */
export interface FluencySummary {
  fileName: string;
  /** The developer's own label for the machine this export came from, for example "Work laptop". */
  machine?: string;
  importedAt: string;
  format?: "cli-fluency";
  generatedAt?: string;
  overallStage?: number;
  overallLabel?: string;
  categories?: FluencyCategory[];
  signals?: FluencySignals;
  values?: { key: string; value: number | string }[];
}

export const STAGE_VALUES = ["skeptic", "explorer", "collaborator", "strategist"] as const;
export const STAGE_LABELS = ["Skeptic", "Explorer", "Collaborator", "Strategist"] as const;

// ---------- Text clean-up ----------
// Windows consoles can turn UTF-8 into code-page-437 look-alikes ("ΓÇö" for "—"). Reverse that when it applies.
const CP437_HIGH =
  "ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■ ";
const CP437_MAP = new Map([...CP437_HIGH].map((ch, i) => [ch, 128 + i]));

export function repairText(s: string): string {
  if (!/[ΓΘ≡∩╢╗]/.test(s)) return s;
  const bytes: number[] = [];
  for (const ch of s) {
    const code = ch.codePointAt(0)!;
    if (code < 128) bytes.push(code);
    else if (CP437_MAP.has(ch)) bytes.push(CP437_MAP.get(ch)!);
    else return s;
  }
  try { return new TextDecoder("utf-8", { fatal: true }).decode(new Uint8Array(bytes)); } catch { return s; }
}

/** Reads a file as text whether it was saved as UTF-8 or UTF-16 (Windows PowerShell 5 writes UTF-16). */
export async function readTextFile(file: File): Promise<string> {
  const buf = new Uint8Array(await file.arrayBuffer());
  if (buf[0] === 0xff && buf[1] === 0xfe) return new TextDecoder("utf-16le").decode(buf.subarray(2));
  if (buf[0] === 0xfe && buf[1] === 0xff) return new TextDecoder("utf-16be").decode(buf.subarray(2));
  if (buf.length > 3 && buf[1] === 0 && buf[3] === 0) return new TextDecoder("utf-16le").decode(buf);
  return new TextDecoder("utf-8").decode(buf);
}

// ---------- Numbers ----------
export const num = (x: unknown): number | undefined => (typeof x === "number" && Number.isFinite(x) ? x : undefined);
export const obj = (x: unknown): Record<string, unknown> => (x && typeof x === "object" && !Array.isArray(x) ? (x as Record<string, unknown>) : {});
export const r1 = (x: number) => Math.round(x * 10) / 10;
export const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : undefined);
export const sumValues = (o: Record<string, unknown>) => Object.values(o).reduce<number>((a, v) => a + (num(v) ?? 0), 0);

export function modelStyleOf(avgModels?: number, switchPct?: number, distinct?: number): ModelStyle | undefined {
  if (avgModels === undefined && switchPct === undefined) return undefined;
  if ((distinct ?? 2) <= 1 || ((switchPct ?? 0) < 15 && (avgModels ?? 1) < 1.3)) return "Model loyalist";
  if ((switchPct ?? 0) >= 40 || (distinct ?? 0) >= 6) return "Model explorer";
  return "Mixed";
}

/** Self-assessment answers (f1–f6) implied by the file. */
export function stageAnswers(f?: FluencySummary): Record<string, string> {
  const out: Record<string, string> = {};
  for (const c of f?.categories ?? []) out[c.qid] = STAGE_VALUES[c.stage - 1];
  return out;
}

export function fileStage(f: FluencySummary | undefined, qid: string): number | undefined {
  return f?.categories?.find((c) => c.qid === qid)?.stage;
}

// ---------- Several machines (ADR-0005) ----------
// The export holds totals for a period, not days, so overlapping days can't be told apart.
// Rule: counts add up, stages take the highest per category, rates are averaged weighted by sessions,
// model and skill lists are joined. "Distinct" counts take the highest file (a lower bound).
const SUM_KEYS = ["sessions", "activeHours", "autonomousTurns", "supervisedTurns", "planTurns", "delegationSessions", "toolCalls", "mcpCalls", "contextRefs", "instructionRefs", "premiumRequests", "multiFileEditSessions", "editTurns", "userCorrections", "sessionsWithUserCorrections", "toolErrors", "skillCalls"] as const;
const MAX_KEYS = ["distinctTools", "mcpServers", "reposWorked", "reposCustomized"] as const;
const RATE_KEYS = ["avgTurns", "multiTurnPct", "toolFailPct", "mcpFailPct", "avgModelsPerSession", "switchPct", "autoPct", "avgFilesPerEditSession", "oneShotEditPct"] as const;

const round2 = (n: number) => Math.round(n * 100) / 100;

function sumMaps(list: (Record<string, number> | undefined)[]): Record<string, number> | undefined {
  const present = list.filter((m): m is Record<string, number> => !!m);
  if (!present.length) return undefined;
  const out: Record<string, number> = Object.create(null);
  for (const m of present) for (const [k, v] of Object.entries(m)) out[k] = (out[k] ?? 0) + v;
  return { ...out };
}

export function mergeSignals(list: FluencySignals[]): FluencySignals {
  const s: FluencySignals = {};
  for (const k of SUM_KEYS) {
    const vals = list.map((x) => x[k]).filter((v): v is number => typeof v === "number");
    if (vals.length) s[k] = round2(vals.reduce((a, b) => a + b, 0));
  }
  for (const k of MAX_KEYS) {
    const vals = list.map((x) => x[k]).filter((v): v is number => typeof v === "number");
    if (vals.length) s[k] = Math.max(...vals);
  }
  for (const k of RATE_KEYS) {
    const pairs = list.flatMap((x) => (typeof x[k] === "number" ? [[x[k] as number, x.sessions ?? 0] as const] : []));
    if (!pairs.length) continue;
    const weight = pairs.reduce((a, [, w]) => a + w, 0);
    s[k] = round2(weight > 0 ? pairs.reduce((a, [v, w]) => a + v * w, 0) / weight : pairs.reduce((a, [v]) => a + v, 0) / pairs.length);
  }
  s.surfaces = sumMaps(list.map((x) => x.surfaces));
  s.workMix = sumMaps(list.map((x) => x.workMix));
  const costs = list.map((x) => x.costMix).filter((c): c is NonNullable<FluencySignals["costMix"]> => !!c);
  if (costs.length) s.costMix = { low: 0, medium: 0, high: 0, unknown: 0 };
  for (const c of costs) for (const k of ["low", "medium", "high", "unknown"] as const) s.costMix![k] += c[k];
  const models = [...new Set(list.flatMap((x) => x.models ?? []))];
  if (models.length) s.models = models;
  const skills = [...new Set(list.flatMap((x) => x.skills ?? []))];
  if (skills.length) s.skills = skills;
  s.modelStyle = modelStyleOf(s.avgModelsPerSession, s.switchPct, models.length || undefined);
  for (const k of Object.keys(s) as (keyof FluencySignals)[]) if (s[k] === undefined) delete s[k];
  return s;
}

/** One view of all a person's Fluency exports, one per machine. */
export function mergeFluency(list: FluencySummary[] | undefined): FluencySummary | undefined {
  if (!list?.length) return undefined;
  if (list.length === 1) return list[0];
  const categories = new Map<string, FluencyCategory>();
  for (const f of list) for (const c of f.categories ?? []) {
    const cur = categories.get(c.qid);
    if (!cur || c.stage > cur.stage) categories.set(c.qid, c);
  }
  const best = list.reduce((a, b) => ((b.overallStage ?? 0) > (a.overallStage ?? 0) ? b : a));
  const dates = list.map((f) => f.generatedAt).filter((d): d is string => !!d).sort();
  const signals = list.map((f) => f.signals).filter((x): x is FluencySignals => !!x);
  const withCategories = list.some((f) => f.categories?.length);
  return {
    fileName: `${list.length} files`,
    importedAt: list.map((f) => f.importedAt).sort().at(-1) ?? "",
    format: withCategories ? "cli-fluency" : undefined,
    generatedAt: dates.at(-1),
    overallStage: best.overallStage,
    overallLabel: best.overallLabel,
    categories: withCategories ? [...categories.values()].sort((a, b) => a.qid.localeCompare(b.qid)) : undefined,
    signals: signals.length ? mergeSignals(signals) : undefined,
    values: withCategories ? undefined : list.flatMap((f) => f.values ?? []).slice(0, 24),
  };
}

/** True when two exports are the same file loaded twice (same time, same sessions, same stages). */
export function sameExport(a: FluencySummary, b: FluencySummary): boolean {
  // Everything read from the file, not only the stages: two real machines with no date or session count and the
  // same stages still differ in their counts, evidence or tips (PR #19 review). The file name, the machine label
  // and when it was attached are not part of the file's content.
  const key = (f: FluencySummary) => stableJson([f.generatedAt, f.overallStage, f.overallLabel, f.categories, f.signals, f.values]);
  return key(a) === key(b);
}

/** JSON with object keys sorted, so the same content always gives the same text. */
function stableJson(x: unknown): string {
  return JSON.stringify(x, (_k, v: unknown) =>
    v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([p], [q]) => (p < q ? -1 : p > q ? 1 : 0))) : v);
}

/** The combined Fluency view of one profile. */
export function fluencyOf(r: { fluency?: FluencySummary[] }): FluencySummary | undefined {
  return mergeFluency(r.fluency);
}
