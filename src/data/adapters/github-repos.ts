// GitHub Copilot usage metrics, repository-level report (`*-repos-1-day` NDJSON) into canonical repository days
// (ADR-0042, spec section 3). Field names checked on 10 Dec 2026 against GitHub's "Data available in Copilot usage
// metrics" page and its example schema: `day`, `repo_owner_name`, `repo_name`, `pull_requests.*` and
// `pull_request_review_times[]`. The report names no person. A missing field gives null, never a zero.
import { addWarning, isDay, newWarnings, type Adapter, type AdapterResult, type RepoActivityDay, type Warnings } from "@/data/canonical";
import { GITHUB_COPILOT, warnUnknown } from "@/data/adapters/github-copilot";

const KNOWN = new Set(["day", "enterprise_id", "organization_id", "repo_id", "repo_owner_name", "repo_name", "repo_visibility", "pull_requests", "pull_request_review_times"]);
const NAME = /^[A-Za-z0-9._-]{1,100}$/;

/** True for a line of the repository-level report: it names a repository and no user. */
export function isRepoRecord(o: Record<string, unknown>): boolean {
  return typeof o.repo_name === "string" && o.user_login === undefined && o.login === undefined && o.user === undefined;
}

/** `owner/name`, lowercased, or "" when either part is missing or not a repository name. */
export function repoKeyOf(o: Record<string, unknown>): string {
  const owner = typeof o.repo_owner_name === "string" ? o.repo_owner_name.trim() : "";
  const name = typeof o.repo_name === "string" ? o.repo_name.trim() : "";
  return NAME.test(owner) && NAME.test(name) ? `${owner}/${name}`.toLowerCase() : "";
}

const count = (x: unknown): number | null => (typeof x === "number" && Number.isFinite(x) && x >= 0 ? Math.round(x) : null);
const minutes = (x: unknown): number | null => (typeof x === "number" && Number.isFinite(x) && x >= 0 ? x : null);

/**
 * The review times for pull requests opened and reviewed by people. GitHub gives one entry per author and reviewer
 * type (today always `human`); an empty list means no data, not zero.
 */
function humanReviews(x: unknown): Record<string, unknown> | null {
  if (!Array.isArray(x)) return null;
  const e = x.find((v) => v && typeof v === "object" && (v as Record<string, unknown>).authored_by === "human" && (v as Record<string, unknown>).reviewed_by === "human");
  return (e as Record<string, unknown> | undefined) ?? null;
}

/** One record into one repository day, or null with the reason in the warnings. */
export function toRepoDay(o: Record<string, unknown>, w: Warnings, unknown: Set<string>): RepoActivityDay | null {
  for (const f of Object.keys(o)) if (!KNOWN.has(f)) unknown.add(f);
  const repo_key = repoKeyOf(o);
  if (!repo_key) { addWarning(w, "skipped: a line without a repository name"); return null; }
  if (!isDay(o.day)) { addWarning(w, "skipped: a line without a day"); return null; }
  const pr = o.pull_requests && typeof o.pull_requests === "object" ? (o.pull_requests as Record<string, unknown>) : {};
  if (!o.pull_requests) addWarning(w, "no pull request counts on some days");
  const rt = humanReviews(o.pull_request_review_times);
  return {
    repo_key, tool: GITHUB_COPILOT, date: o.day,
    prs_merged: count(pr.total_merged),
    prs_merged_ai_authored: count(pr.total_merged_created_by_copilot),
    prs_merged_ai_reviewed: count(pr.total_merged_reviewed_by_copilot),
    prs_created_by_agent: count(pr.total_created_by_copilot),
    min_to_merge_median: minutes(pr.median_minutes_to_merge),
    min_ready_to_first_review_median: minutes(rt?.median_minutes_ready_to_first_review),
    min_ready_to_first_review_p90: minutes(rt?.p90_minutes_ready_to_first_review),
    review_prs: count(rt?.total_merged),
  };
}

export const githubReposAdapter: Adapter = {
  tool: GITHUB_COPILOT,
  fills: {
    RepoActivityDay: ["repo_key", "tool", "date", "prs_merged", "prs_merged_ai_authored", "prs_merged_ai_reviewed", "prs_created_by_agent",
      "min_to_merge_median", "min_ready_to_first_review_median", "min_ready_to_first_review_p90"],
  },
  read(records): AdapterResult {
    const warnings = newWarnings();
    const unknown = new Set<string>();
    const byDay = new Map<string, RepoActivityDay>();
    for (const o of records) {
      const d = toRepoDay(o, warnings, unknown);
      // The same repository and day twice in one file: the later line wins.
      if (d) byDay.set(`${d.repo_key}|${d.date}`, d);
    }
    warnUnknown(warnings, unknown);
    return { activity: [], repos: [...byDay.values()], warnings };
  },
};
