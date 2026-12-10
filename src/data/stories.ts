// Value stories (OC-06, step B3a): what AI unblocked, written by a lead in a fixed shape (problem, value range, the
// number it moves). Shown beside the board's numbers, never added to them (metric-definitions Part 3, "ROI range").
// In memory and in the team pack the lead keeps (ADR-0022). A story names a team, never a person.

export const VALUE_TYPES = ["Time back", "Cost avoided", "Revenue", "Risk reduced", "Quality"] as const;
export type ValueType = (typeof VALUE_TYPES)[number];

export interface ValueStory {
  id: string;
  /** A short title: "Release notes written by an agent". */
  title: string;
  team: string;
  type: ValueType;
  /** The problem it solved or unblocked. */
  problem: string;
  /** The value range the team estimates, in the Circle's currency label. */
  low: number;
  high: number;
  /** The number or line it moves, or where the evidence is ("OC-01 lead time", "support tickets"). Optional. */
  evidence: string;
  /** The day it was added, YYYY-MM-DD. */
  added: string;
}

export const MAX_STORIES = 50;
const TEXT_MAX = { title: 80, team: 80, problem: 400, evidence: 120 } as const;
export const MONEY_MAX = 1e9;

const text = (x: unknown, max: number) => (typeof x === "string" ? x.trim().slice(0, max) : "");
const money = (x: unknown) => (typeof x === "number" && Number.isFinite(x) && x >= 0 && x <= MONEY_MAX ? x : undefined);

/** One story from a team pack or the form, or null when it lacks a title, a team or a valid range. */
export function cleanStory(x: unknown): ValueStory | null {
  if (!x || typeof x !== "object" || Array.isArray(x)) return null;
  const o = x as Record<string, unknown>;
  const title = text(o.title, TEXT_MAX.title), team = text(o.team, TEXT_MAX.team);
  const low = money(o.low), high = money(o.high);
  const type = VALUE_TYPES.find((t) => t === o.type);
  const added = typeof o.added === "string" && /^\d{4}-\d{2}-\d{2}$/.test(o.added) ? o.added : "";
  const id = text(o.id, 60);
  if (!title || !team || low === undefined || high === undefined || low > high || !type || !added || !id) return null;
  return { id, title, team, type, problem: text(o.problem, TEXT_MAX.problem), low, high, evidence: text(o.evidence, TEXT_MAX.evidence), added };
}

/** Stories from a pack: at most 50, the later of two with the same id wins. */
export function parseStories(x: unknown): ValueStory[] {
  if (!Array.isArray(x)) return [];
  return mergeStories([], x.slice(0, MAX_STORIES).flatMap((s) => { const c = cleanStory(s); return c ? [c] : []; }));
}

/** Adds stories by id: an incoming story replaces the one with its id. Newest first, at most 50. */
export function mergeStories(cur: readonly ValueStory[], add: readonly ValueStory[]): ValueStory[] {
  const map = new Map(cur.map((s) => [s.id, s]));
  for (const s of add) map.set(s.id, s);
  return [...map.values()].sort((a, b) => b.added.localeCompare(a.added) || a.title.localeCompare(b.title)).slice(0, MAX_STORIES);
}

/** OC-06: how many stories and their summed range. Labelled Estimated: teams write the ranges. */
export function storiesSummary(stories: readonly ValueStory[]): { count: number; low: number; high: number; types: ValueType[] } {
  return {
    count: stories.length,
    low: stories.reduce((s, x) => s + x.low, 0),
    high: stories.reduce((s, x) => s + x.high, 0),
    types: VALUE_TYPES.filter((t) => stories.some((s) => s.type === t)),
  };
}
