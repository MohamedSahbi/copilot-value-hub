// The delivery file: team-week delivery rows (spec section 2, `DeliveryRecord`), read through the one adapter
// interface (ADR-0042) with a tolerant parser (ADR-0027). The delivery kit's script writes it on the user's machine
// (decision 182, ADR-0050); a CSV filled by hand from the template reads the same way. No person is ever in it.
import { addWarning, isDay, newWarnings, type Adapter, type AdapterResult, type DeliveryRecord } from "@/data/canonical";
import { teamScopeId } from "@/data/scope";

export const DELIVERY = "delivery";

/** The columns, in the order the template and the script write them. */
export const DELIVERY_COLUMNS = [
  "team_key", "repo_key", "week_start", "prs_merged", "pr_size_median", "pr_size_p90", "review_hours_median", "review_hours_p90",
  "lead_time_hours_median", "deploys", "change_failure_rate", "rework_rate", "incidents", "vuln_fix_days_median",
  "share_new_work", "reviews_per_reviewer", "prs_unreviewed",
] as const;

type NumberColumn = Exclude<(typeof DELIVERY_COLUMNS)[number], "team_key" | "repo_key" | "week_start">;
const COUNTS: ReadonlySet<NumberColumn> = new Set(["prs_merged", "deploys", "incidents", "prs_unreviewed"]);
const RATES: ReadonlySet<NumberColumn> = new Set(["change_failure_rate", "rework_rate", "share_new_work"]);
const NUMBER_COLUMNS = DELIVERY_COLUMNS.filter((c): c is NumberColumn => c !== "team_key" && c !== "repo_key" && c !== "week_start");
const KNOWN: ReadonlySet<string> = new Set(DELIVERY_COLUMNS);

/** True for a CSV whose header names a team and a week: the delivery file, not a list of profiles. */
export function isDeliveryCsv(rows: readonly Record<string, string>[]): boolean {
  const head = rows[0];
  return !!head && "team_key" in head && "week_start" in head;
}

/** The Monday of the week a day falls in (UTC). */
export function mondayOf(day: string): string {
  const t = Date.parse(`${day}T00:00:00Z`);
  const wd = (new Date(t).getUTCDay() + 6) % 7;
  return new Date(t - wd * 86_400_000).toISOString().slice(0, 10);
}

/** One cell as a number, or null when empty. A cell that can't be a value for its column is null with a warning. */
function cell(raw: string | undefined, col: NumberColumn, warn: (reason: string) => void): number | null {
  const t = (raw ?? "").trim();
  if (!t) return null;
  const n = Number(t);
  if (!Number.isFinite(n) || n < 0) { warn(`not a number of 0 or more in ${col}`); return null; }
  if (COUNTS.has(col) && !Number.isInteger(n)) { warn(`not a whole number in ${col}`); return null; }
  if (RATES.has(col) && n > 1) { warn(`a share above 1 in ${col} (write 0.25 for 25%)`); return null; }
  return n;
}

/** Delivery rows from the CSV's rows. Unknown columns load with a warning; a row without a team or a real day is skipped. */
export const deliveryAdapter: Adapter<Record<string, string>> = {
  tool: DELIVERY,
  fills: { DeliveryRecord: DELIVERY_COLUMNS },
  read(records): AdapterResult {
    const warnings = newWarnings();
    const warn = (reason: string) => addWarning(warnings, reason);
    const rows = new Map<string, DeliveryRecord>();
    const unknown = new Set<string>();
    for (const r of records) {
      for (const k of Object.keys(r)) if (!KNOWN.has(k) && k.trim()) unknown.add(k);
      const team = (r.team_key ?? "").trim();
      let week = (r.week_start ?? "").trim();
      if (!team) { warn("skipped: a row without a team"); continue; }
      if (!isDay(week)) { warn("skipped: a row without a real week_start (YYYY-MM-DD)"); continue; }
      if (mondayOf(week) !== week) { warn("week_start not a Monday: counted in the week it falls in"); week = mondayOf(week); }
      const row = { team_key: team, repo_key: (r.repo_key ?? "").trim() || null, week_start: week } as DeliveryRecord;
      for (const c of NUMBER_COLUMNS) row[c] = cell(r[c], c, warn);
      const key = deliveryKey(row);
      if (rows.has(key)) warn("the same team, repo and week twice: the later row is kept");
      rows.set(key, row);
    }
    for (const k of unknown) addWarning(warnings, `unknown column: ${k}`);
    return { activity: [], delivery: [...rows.values()], warnings };
  },
};

export const deliveryKey = (d: Pick<DeliveryRecord, "team_key" | "repo_key" | "week_start">) => `${teamScopeId(d.team_key)}|${(d.repo_key ?? "").toLowerCase()}|${d.week_start}`;

/** Adds rows from a newer file: a team's repo-week in the newer file replaces the same one from an older file. */
export function mergeDelivery(cur: readonly DeliveryRecord[], add: readonly DeliveryRecord[]): DeliveryRecord[] {
  const map = new Map(cur.map((d) => [deliveryKey(d), d]));
  for (const d of add) map.set(deliveryKey(d), d);
  return [...map.values()];
}

/** What a loaded delivery file added, for the file list: "delivery data for 2 teams, 3 repos, 8 weeks". */
export function describeDelivery(rows: readonly DeliveryRecord[]): string {
  const teams = new Set(rows.map((r) => teamScopeId(r.team_key))).size;
  const repos = new Set(rows.flatMap((r) => (r.repo_key ? [r.repo_key.toLowerCase()] : []))).size;
  const weeks = new Set(rows.map((r) => r.week_start)).size;
  return `delivery data for ${teams} ${teams === 1 ? "team" : "teams"}${repos ? `, ${repos} ${repos === 1 ? "repo" : "repos"}` : ""}, ${weeks} ${weeks === 1 ? "week" : "weeks"}`;
}

/** OUT-03 needs this many merged PRs in the 4 weeks (spec section 8, rule 1). */
export const MIN_MERGED_PRS = 20;
/** The tile covers the latest 4 weeks of the team's rows. */
export const DELIVERY_WEEKS = 4;

export interface MedianP90 { median: number; p90: number | null }

export interface ReviewAndSize {
  /** First and last Monday of the 4 weeks. */
  from: string;
  to: string;
  /** Merged PRs in the 4 weeks; null when no row gives the count. */
  prs: number | null;
  /** OUT-03 in hours: median of the weekly medians (one per repo and week), and of the weekly p90s (ADR-0051). Null with no value, or under 20 merged PRs. */
  review: MedianP90 | null;
  /** True when review times are hidden because fewer than 20 PRs were merged (or the count is missing). */
  fewPrs: boolean;
  /**
   * Merged PRs in the 4 weeks with no review by someone other than their author before the merge (`prs_unreviewed`).
   * They are not in the review time. Null unless every row in the 4 weeks gives it, when it is more than were merged, or under 20 merged PRs, like review times.
   */
  unreviewed: number | null;
  /** OUT-04 in lines changed, the same way. Null with no value. */
  size: MedianP90 | null;
  /**
   * Teams in the row with no delivery rows at all. In "Small teams combined" a missing team hides every number, so a
   * small team never shows alone (ADR-0044); `review` and `size` are null then.
   */
  missing: string[];
}

export function median(xs: readonly number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

function pair(rows: readonly DeliveryRecord[], med: NumberColumn, p90: NumberColumn): MedianP90 | null {
  const m = median(rows.flatMap((r) => (r[med] === null ? [] : [r[med]!])));
  if (m === null) return null;
  return { median: m, p90: median(rows.flatMap((r) => (r[p90] === null ? [] : [r[p90]!]))) };
}

/**
 * OUT-03 with OUT-04 for a row of the team board: the teams' latest 4 weeks of delivery rows. For "Small teams
 * combined" every team's weeks count together, so no small team shows alone (ADR-0044). Null with no rows at all.
 */
export function reviewAndSize(rows: readonly DeliveryRecord[], teams: readonly string[]): ReviewAndSize | null {
  return latestWeeks(teamRows(rows, teams), teams);
}

/**
 * The rows of these teams (every team when `teams` is left out), each team-week counted once: a week with a team total
 * (no repo) uses that row only, so repo rows for the same week can't count twice.
 */
export function teamRows(rows: readonly DeliveryRecord[], teams?: readonly string[]): DeliveryRecord[] {
  const ids = teams && new Set(teams.map(teamScopeId));
  const picked = ids ? rows.filter((r) => ids.has(teamScopeId(r.team_key))) : [...rows];
  const totals = new Set(picked.filter((r) => !r.repo_key).map((r) => `${teamScopeId(r.team_key)}|${r.week_start}`));
  return picked.filter((r) => !r.repo_key || !totals.has(`${teamScopeId(r.team_key)}|${r.week_start}`));
}

/** The latest 4 weeks of `mine`: OUT-03 with OUT-04. `teams` must all have rows in those weeks, or nothing shows. */
function latestWeeks(mine: readonly DeliveryRecord[], teams: readonly string[]): ReviewAndSize | null {
  if (!mine.length) return null;
  const to = mine.map((r) => r.week_start).sort().at(-1)!;
  const from = new Date(Date.parse(`${to}T00:00:00Z`) - (DELIVERY_WEEKS - 1) * 7 * 86_400_000).toISOString().slice(0, 10);
  const win = mine.filter((r) => r.week_start >= from);
  const counts = win.flatMap((r) => (r.prs_merged === null ? [] : [r.prs_merged]));
  const prs = counts.length ? counts.reduce((a, b) => a + b, 0) : null;
  const fewPrs = prs === null || prs < MIN_MERGED_PRS;
  // A team counts as present only with rows in the 4 weeks: older rows add nothing to the numbers.
  const have = new Set(win.map((r) => teamScopeId(r.team_key)));
  const missing = teams.filter((t) => !have.has(teamScopeId(t)));
  if (missing.length) return { from, to, prs: null, fewPrs: false, review: null, unreviewed: null, size: null, missing };
  // Only when every row in the 4 weeks gives it, and never more than were merged: a part-filled count would look complete.
  const skipped = win.every((r) => r.prs_unreviewed !== null) ? win.reduce((a, r) => a + r.prs_unreviewed!, 0) : null;
  return {
    from, to, prs, fewPrs,
    review: fewPrs ? null : pair(win, "review_hours_median", "review_hours_p90"),
    unreviewed: fewPrs || skipped === null || skipped > prs! ? null : skipped,
    size: pair(win, "pr_size_median", "pr_size_p90"),
    missing,
  };
}

/**
 * OUT-03 with OUT-04 for a project: the delivery rows of its repositories (rows with a `repo_key`, from the kit's
 * `byRepo`, decision 194), whichever team they are under. Team totals without a repository can't be split, so they
 * don't count. Null when no row names one of the repositories.
 */
export function projectReviewAndSize(rows: readonly DeliveryRecord[], repos: readonly string[]): ReviewAndSize | null {
  const want = new Set(repos.map((r) => r.toLowerCase()));
  return latestWeeks(rows.filter((r) => !!r.repo_key && want.has(r.repo_key.toLowerCase())), []);
}
