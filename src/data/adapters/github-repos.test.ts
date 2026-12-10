import { describe, expect, it } from "vitest";
import { githubReposAdapter, isRepoRecord, repoKeyOf } from "@/data/adapters/github-repos";
import { parseNdjson } from "@/data/files";

// Shaped like GitHub's example schema for the repository-level report (checked 10 Dec 2026). Invented names.
const rec = (over: Record<string, unknown> = {}) => ({
  day: "2026-07-14", enterprise_id: "1", organization_id: "2", repo_id: "3", repo_owner_name: "Acme-Sample", repo_name: "Example-Service", repo_visibility: "INTERNAL",
  pull_requests: { total_reviewed: 4, total_created: 5, total_created_by_copilot: 2, total_reviewed_by_copilot: 3, total_merged: 4, median_minutes_to_merge: 300,
    total_merged_created_by_copilot: 1, total_merged_reviewed_by_copilot: 2, copilot_suggestions_by_comment_type: [] },
  pull_request_review_times: [
    { authored_by: "copilot", reviewed_by: "human", total_merged: 9, median_minutes_ready_to_first_review: 1 },
    { authored_by: "human", reviewed_by: "human", total_merged: 3, median_minutes_ready_to_first_review: 90, p90_minutes_ready_to_first_review: 400 },
  ],
  ...over,
});

describe("GitHub repository-level report (repos-1-day)", () => {
  it("tells a repository line from a user line", () => {
    expect(isRepoRecord(rec())).toBe(true);
    expect(isRepoRecord({ user_login: "a", repo_name: "x" })).toBe(false);
    expect(repoKeyOf(rec())).toBe("acme-sample/example-service");
    expect(repoKeyOf(rec({ repo_owner_name: "a b" }))).toBe("");
  });
  it("maps the documented fields, and only human review times", () => {
    const { repos, activity, warnings } = githubReposAdapter.read([rec()]);
    expect(activity).toEqual([]);
    expect(repos).toEqual([{
      repo_key: "acme-sample/example-service", tool: "github-copilot", date: "2026-07-14", prs_merged: 4, prs_merged_ai_authored: 1, prs_merged_ai_reviewed: 2,
      prs_created_by_agent: 2, min_to_merge_median: 300, min_ready_to_first_review_median: 90, min_ready_to_first_review_p90: 400, review_prs: 3,
    }]);
    expect(Object.keys(warnings)).toEqual([]);
  });
  it("gives null, never 0, for what is missing, and names unknown fields and skipped lines", () => {
    const { repos = [], warnings } = githubReposAdapter.read([rec({ pull_requests: undefined, pull_request_review_times: [], new_field: 1 }), rec({ day: "2026-02-30" }), rec({ repo_name: "" })]);
    expect(repos).toHaveLength(1);
    expect(Object.values(repos[0]).filter((v) => v === 0)).toEqual([]);
    expect(repos[0].prs_merged).toBeNull();
    expect(repos[0].min_ready_to_first_review_median).toBeNull();
    expect(warnings).toMatchObject({ "field not read: new_field": 1, "skipped: a line without a day": 1, "skipped: a line without a repository name": 1, "no pull request counts on some days": 1 });
  });
  it("keeps repository lines apart when a file is parsed", () => {
    const p = parseNdjson(`${JSON.stringify(rec())}\n${JSON.stringify({ user_login: "a", day: "2026-07-14" })}\n{"x":1}`);
    expect(p.lines.map((l) => l.login)).toEqual(["a"]);
    expect(p.repos).toHaveLength(1);
    expect(p.skipped).toEqual({ "without a login": 1 });
  });
});
