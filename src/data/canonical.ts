// The canonical data model (ADR-0042, spec `docs/specs/boards-and-kpis.md` section 2).
// Every source is read by an adapter into these rows; boards and KPI functions read only these, never export fields.
// A field is null when the source doesn't give it: null is never turned into 0. Dates are YYYY-MM-DD in UTC.

/** What a person used a tool for on a day. */
export const SURFACES = ["completion", "chat", "ide_agent", "cli", "cloud_agent", "code_review_active", "code_review_passive", "app", "other"] as const;
export type Surface = (typeof SURFACES)[number];

/** One person, one tool, one day. */
export interface ToolActivityDay {
  /** The ID the source names the person by (a GitHub handle or a work email), trimmed and lowercased. Never hashed here (ADR-0045). */
  person_key: string;
  /** A slug such as `github-copilot`. */
  tool: string;
  date: string;
  surfaces: Surface[];
  /** The tool's own consumption unit, not money. */
  credits_used: number | null;
  /** The tool's own phase label, kept raw to compare with ours. Never shown as the phase. */
  vendor_phase: string | null;
}

/** Problems an adapter met, by reason, with a count (for example "unknown field: foo": 3). Never person data. */
export type Warnings = Record<string, number>;

export function addWarning(w: Warnings, reason: string, n = 1): void {
  w[reason] = (w[reason] ?? 0) + n;
}

export interface AdapterResult {
  activity: ToolActivityDay[];
  warnings: Warnings;
}

/** The canonical entities an adapter can fill. */
export type Entity = "ToolActivityDay" | "RepoActivityDay" | "SeatAssignment" | "CostRecord" | "DeliveryRecord" | "SurveyResponse";

/**
 * Every source goes through one interface (ADR-0042): raw records in, canonical rows and warnings out.
 * A file picked by hand today and a connector later give the same rows.
 */
export interface Adapter<Raw = Record<string, unknown>> {
  /** The tool slug the rows carry. */
  tool: string;
  /** Which canonical entities and fields it fills, so a board can say what a source can and can't show. */
  fills: Partial<Record<Entity, readonly string[]>>;
  read(records: Iterable<Raw>): AdapterResult;
}

/** True for a real calendar day written YYYY-MM-DD, so "2026-13-01" or "2026-02-30" is never read as a day. */
export function isDay(x: unknown): x is string {
  if (typeof x !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(x)) return false;
  const t = Date.parse(`${x}T00:00:00Z`);
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === x;
}

const key = (d: Pick<ToolActivityDay, "person_key" | "tool" | "date">) => `${d.person_key}|${d.tool}|${d.date}`;

/**
 * Adds rows from a newer file: a person's day in the newer file replaces the same day from an older one,
 * so two overlapping exports never count a day twice.
 */
export function mergeActivity(cur: readonly ToolActivityDay[], add: readonly ToolActivityDay[]): ToolActivityDay[] {
  const map = new Map(cur.map((d) => [key(d), d]));
  for (const d of add) map.set(key(d), d);
  return [...map.values()];
}

/** The latest day in the rows, or undefined when there are none. */
export function latestDay(rows: readonly Pick<ToolActivityDay, "date">[]): string | undefined {
  let last: string | undefined;
  for (const r of rows) if (!last || r.date > last) last = r.date;
  return last;
}
