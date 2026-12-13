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

/**
 * One repository, one tool, one day: pull request counts and review times from a repository-level report
 * (GitHub's `*-repos-1-day`). No person is named in it. Null means the report didn't give it, never 0.
 */
export interface RepoActivityDay {
  /** `owner/name`, trimmed and lowercased. */
  repo_key: string;
  tool: string;
  date: string;
  prs_merged: number | null;
  prs_merged_ai_authored: number | null;
  prs_merged_ai_reviewed: number | null;
  prs_created_by_agent: number | null;
  /** Minutes, for pull requests opened and reviewed by people. */
  min_to_merge_median: number | null;
  min_ready_to_first_review_median: number | null;
  min_ready_to_first_review_p90: number | null;
  /** Pull requests the review times cover. */
  review_prs: number | null;
}

/** Problems an adapter met, by reason, with a count (for example "unknown field: foo": 3). Never person data. */
export type Warnings = Record<string, number>;

/** An empty set of warnings with no prototype, so a reason taken from file text such as `__proto__` or `constructor` counts like any other. */
export function newWarnings(): Warnings {
  return Object.create(null) as Warnings;
}

export function addWarning(w: Warnings, reason: string, n = 1): void {
  w[reason] = (Object.hasOwn(w, reason) ? w[reason] : 0) + n;
}

/**
 * Where a survey answer came from. `fluency_export` is the AI Engineering Fluency file a developer attaches: its
 * stages are self-reported evidence, read like answers (decision 158).
 */
export type Instrument = "self_assessment" | "fluency_export" | "pulse";

/** One answer to one item by one person (or by nobody, for an anonymous pulse) on one day. */
export interface SurveyResponse {
  /** The person's ID inside the Circle (handle, or work email without one). Null for anonymous answers. Never hashed here. */
  respondent_key: string | null;
  /** The team scope id, for example `team:heron`. Null when the answer names no team. */
  team_key: string | null;
  date: string;
  instrument: Instrument;
  /** A question id from the question bank (for example `f3`), or `overall` for a Fluency file's overall stage. */
  item_id: string;
  /** The answer as given: a choice, a number, or a list of choices. */
  value: string | number | string[];
}

export interface AdapterResult {
  activity: ToolActivityDay[];
  /** Survey rows, from adapters that read answers rather than tool use. */
  surveys?: SurveyResponse[];
  /** Repository days, from adapters that read a repository-level report. */
  repos?: RepoActivityDay[];
  /** Team-week delivery rows, from the delivery file. */
  delivery?: DeliveryRecord[];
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

export const activityKey = (d: Pick<ToolActivityDay, "person_key" | "tool" | "date">) => `${d.person_key}|${d.tool}|${d.date}`;

/**
 * Adds rows from a newer file: a person's day in the newer file replaces the same day from an older one,
 * so two overlapping exports never count a day twice.
 */
export function mergeActivity(cur: readonly ToolActivityDay[], add: readonly ToolActivityDay[]): ToolActivityDay[] {
  const map = new Map(cur.map((d) => [activityKey(d), d]));
  for (const d of add) map.set(activityKey(d), d);
  return [...map.values()];
}

export const repoDayKey = (d: Pick<RepoActivityDay, "repo_key" | "tool" | "date">) => `${d.repo_key}|${d.tool}|${d.date}`;

/** Adds repository days from a newer file: the same repository and day from the newer file wins. */
export function mergeRepoActivity(cur: readonly RepoActivityDay[], add: readonly RepoActivityDay[]): RepoActivityDay[] {
  const map = new Map(cur.map((d) => [repoDayKey(d), d]));
  for (const d of add) map.set(repoDayKey(d), d);
  return [...map.values()];
}

/** The latest day in the rows, or undefined when there are none. */
export function latestDay(rows: readonly Pick<ToolActivityDay, "date">[]): string | undefined {
  let last: string | undefined;
  for (const r of rows) if (!last || r.date > last) last = r.date;
  return last;
}

/**
 * One team's repo, one week of delivery: team-repo-week grain, never a person (spec section 2, decision 194). From the delivery file the
 * delivery kit's script writes, or a CSV filled by hand. `review_hours_p90` is added to the spec's list for OUT-03's p90
 * (ADR-0050). Null means the source doesn't give it, never 0. Rates are 0–1.
 */
export interface DeliveryRecord {
  /** The team's name as in people's profiles, for example `Customer Portal`. Matched like a team (`teamScopeId`). */
  team_key: string;
  /** The repo, for example `contoso/Web/portal` (Azure DevOps) or `contoso/api` (GitHub). Null for a row that covers
   * all of a team's repos, such as one filled by hand. Repo names are about code, never about people. */
  repo_key: string | null;
  /** The Monday the week starts on, YYYY-MM-DD (UTC). */
  week_start: string;
  prs_merged: number | null;
  /** Lines changed (added plus deleted) per merged PR. */
  pr_size_median: number | null;
  pr_size_p90: number | null;
  /** Hours from a PR being opened for review to its first review by someone other than its author. Human reviews only. */
  review_hours_median: number | null;
  review_hours_p90: number | null;
  lead_time_hours_median: number | null;
  deploys: number | null;
  change_failure_rate: number | null;
  rework_rate: number | null;
  incidents: number | null;
  vuln_fix_days_median: number | null;
  share_new_work: number | null;
  reviews_per_reviewer: number | null;
  /** Merged PRs with no review by someone other than their author before the merge. */
  prs_unreviewed: number | null;
}
