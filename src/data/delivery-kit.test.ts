import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  azureOutcome, checkSettings, COLUMNS, githubOutcome, isProduction, productionNames, draftSettings, fieldNames, findClones, parseRemote, projectDraft, lastFullWeeks, median, mergeRows, mondayOf, p90, readCsv, teamWeekRows, toCsv, weeksBetween,
} from "../../public/delivery-kit/copilot-value-hub/scripts/make-delivery-file.mjs";
import { DELIVERY_COLUMNS, deliveryAdapter } from "@/data/delivery";
import { parseCsv } from "@/lib/csv";

// The delivery kit's script (decision 182, ADR-0050): only its counting is tested here; reading the sources needs a sign-in.

const pr = (team: string, mergedAt: string, v: Partial<{ repo: string; readyAt: string; firstReviewAt: string | null; firstCommitAt: string; size: number | null; reviewers: string[] }> = {}) =>
  ({ team, repo: v.repo, mergedAt, readyAt: v.readyAt ?? mergedAt, firstReviewAt: v.firstReviewAt ?? null, firstCommitAt: v.firstCommitAt, size: v.size ?? null, reviewers: v.reviewers ?? [] });

describe("delivery kit script", () => {
  it("writes the hub's columns, in the hub's order, and the template matches", () => {
    expect(COLUMNS).toEqual([...DELIVERY_COLUMNS]);
    const template = readFileSync(new URL("../../public/delivery-kit/delivery-template.csv", import.meta.url), "utf8");
    expect(template.trim()).toBe(DELIVERY_COLUMNS.join(","));
  });

  it("counts weeks from Monday, and medians and p90 the usual way", () => {
    expect(mondayOf("2026-11-08T23:00:00Z")).toBe("2026-11-02");
    expect(weeksBetween("2026-11-04", "2026-11-16")).toEqual(["2026-11-02", "2026-11-09", "2026-11-16"]);
    expect(median([5, 1, 3, 2])).toBe(2.5);
    expect(p90([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])).toBe(9);
    expect(p90([])).toBeNull();
    expect(lastFullWeeks(2, new Date("2026-12-10T12:00:00Z"))).toEqual({ from: "2026-11-23", to: "2026-12-06" });
  });

  it("makes one row per team and week, with 0 merged PRs in an empty week and no names in it", () => {
    const rows = teamWeekRows([
      pr("Heron", "2026-11-03T10:00:00Z", { readyAt: "2026-11-02T10:00:00Z", firstReviewAt: "2026-11-02T14:00:00Z", size: 100, reviewers: ["ana", "bo"] }),
      pr("Heron", "2026-11-04T10:00:00Z", { readyAt: "2026-11-03T10:00:00Z", firstReviewAt: "2026-11-03T12:00:00Z", size: 40, reviewers: ["ana"] }),
      pr("Heron", "2026-11-05T10:00:00Z", { size: 300 }),
    ], ["Heron", "Wren"], "2026-11-02", "2026-11-15");
    expect(rows.map((r) => [r.team_key, r.week_start, r.prs_merged])).toEqual([
      ["Heron", "2026-11-02", 3], ["Heron", "2026-11-09", 0], ["Wren", "2026-11-02", 0], ["Wren", "2026-11-09", 0],
    ]);
    expect(rows[0]).toMatchObject({ pr_size_median: 100, pr_size_p90: 300, review_hours_median: 3, review_hours_p90: 4, reviews_per_reviewer: 1.5, prs_unreviewed: 1, rework_rate: null });
    expect(rows[1]).toMatchObject({ pr_size_median: null, review_hours_median: null, reviews_per_reviewer: null, prs_unreviewed: 0 });
    expect(toCsv(rows)).not.toMatch(/ana|bo\b/);
  });

  it("counts a PR first reviewed after it merged as merged without review, and leaves it out of review times", () => {
    const [row] = teamWeekRows([
      pr("Heron", "2026-11-03T10:00:00Z", { readyAt: "2026-11-02T10:00:00Z", firstReviewAt: "2026-11-02T12:00:00Z", reviewers: ["ana"] }),
      pr("Heron", "2026-11-04T10:00:00Z", { readyAt: "2026-11-03T10:00:00Z", firstReviewAt: "2026-11-05T10:00:00Z", reviewers: ["bo"] }),
    ], ["Heron"], "2026-11-02", "2026-11-08");
    expect(row).toMatchObject({ prs_merged: 2, prs_unreviewed: 1, review_hours_median: 2, review_hours_p90: 2 });
  });

  it("counts a review left while the PR was still a draft as 0 hours, never below", () => {
    const [row] = teamWeekRows([pr("Heron", "2026-11-03T10:00:00Z", { readyAt: "2026-11-02T10:00:00Z", firstReviewAt: "2026-11-01T10:00:00Z" })], ["Heron"], "2026-11-02", "2026-11-08");
    expect(row.review_hours_median).toBe(0);
  });

  it("writes a file the hub reads back without warnings, guards formula cells, and keeps older weeks on a rerun", () => {
    const rows = teamWeekRows([pr("=Heron", "2026-11-03T10:00:00Z", { size: 10 })], ["=Heron"], "2026-11-02", "2026-11-08");
    const text = toCsv(rows);
    expect(text).toContain("'=Heron");
    const back = deliveryAdapter.read(parseCsv(text));
    expect(back.warnings).toEqual({});
    expect(back.delivery?.[0]).toMatchObject({ team_key: "=Heron", prs_merged: 1, pr_size_median: 10 });
    const old = readCsv(toCsv(teamWeekRows([], ["=Heron"], "2026-10-26", "2026-11-08")));
    const merged = mergeRows(old, rows);
    expect(merged.map((r) => [r.week_start, r.prs_merged])).toEqual([["2026-10-26", "0"], ["2026-11-02", 1]]);
  });

  it("writes team totals by default and repo rows on request, and a new run replaces the other kind for its weeks", () => {
    const prs = [
      { ...pr("Heron", "2026-11-03T10:00:00Z", { size: 10 }), repo: "org/p/web" },
      { ...pr("Heron", "2026-11-04T10:00:00Z", { size: 30 }), repo: "org/p/api" },
    ];
    const total = teamWeekRows(prs, ["Heron"], "2026-11-02", "2026-11-08");
    expect(total.map((r) => [r.repo_key, r.prs_merged, r.pr_size_median])).toEqual([[null, 2, 20]]);
    const byRepo = teamWeekRows(prs, [{ team: "Heron", repo: "org/p/web" }, { team: "Heron", repo: "org/p/api" }], "2026-11-02", "2026-11-08");
    expect(byRepo.map((r) => [r.repo_key, r.prs_merged])).toEqual([["org/p/api", 1], ["org/p/web", 1]]);
    const older = teamWeekRows([], ["Heron"], "2026-10-26", "2026-11-01");
    expect(mergeRows([...older, ...total], byRepo).map((r) => [r.repo_key, r.week_start])).toEqual([[null, "2026-10-26"], ["org/p/api", "2026-11-02"], ["org/p/web", "2026-11-02"]]);
    expect(mergeRows(byRepo, total).map((r) => r.repo_key)).toEqual([null]);
    expect(checkSettings({ schema: "cvh.delivery-settings/1", byRepo: "yes", repos: [{ source: "github", repo: "o/r", team: "Wren" }] })).toEqual(['"byRepo" should be true or false']);
  });

  it("says plainly what a settings file is missing", () => {
    expect(checkSettings({ schema: "cvh.delivery-settings/1", repos: [{ source: "azure-devops", organization: "o", project: "p", repo: "r", team: "Heron" }, { source: "github", repo: "o/r", team: "Wren" }] })).toEqual([]);
    // All repos of an Azure DevOps project or a GitHub organisation, for one team.
    expect(checkSettings({ schema: "cvh.delivery-settings/1", repos: [{ source: "azure-devops", organization: "o", project: "p", repo: "*", team: "Heron" }, { source: "github", repo: "o/*", team: "Wren" }] })).toEqual([]);
    expect(checkSettings({ schema: "x", repos: [{ source: "github", repo: "nope" }, { source: "gitlab", team: "T" }] })).toEqual([
      '"schema" should be "cvh.delivery-settings/1"', 'repo 1 needs "team": the team\'s name as in people\'s profiles', 'repo 1 needs "repo" as owner/name, or owner/* for all of them',
      'repo 2 needs "source": "azure-devops" or "github"',
    ]);
  });

  it("--check lists field names only, never values", () => {
    expect(fieldNames({ pullRequestId: 7, createdBy: { displayName: "Ana" }, reviewers: [{ vote: 10 }] })).toEqual(["pullRequestId", "createdBy", "createdBy.displayName", "reviewers", "reviewers[].vote"]);
  });
});

describe("first setup: finding clones", () => {
  it("reads the place, organisation, project and repo from a remote URL", () => {
    const ado = { source: "azure-devops", organization: "contoso", project: "My Web", repo: "portal" };
    expect(parseRemote("https://contoso@dev.azure.com/contoso/My%20Web/_git/portal")).toEqual(ado);
    expect(parseRemote("git@ssh.dev.azure.com:v3/contoso/My%20Web/portal")).toEqual(ado);
    expect(parseRemote("contoso@vs-ssh.visualstudio.com:v3/contoso/My%20Web/portal")).toEqual(ado);
    expect(parseRemote("https://contoso.visualstudio.com/DefaultCollection/My%20Web/_git/portal")).toEqual(ado);
    expect(parseRemote("https://github.com/contoso/fleet-api.git")).toEqual({ source: "github", repo: "contoso/fleet-api" });
    expect(parseRemote("git@github.com:contoso/fleet-api.git")).toEqual({ source: "github", repo: "contoso/fleet-api" });
    expect(parseRemote("https://acme.ghe.com/team/tool")).toEqual({ source: "github", repo: "team/tool", host: "acme.ghe.com" });
    expect(parseRemote("https://gitlab.com/a/b.git")).toBeNull();
  });

  it("drafts a settings file with each repo once, its clone for Azure DevOps, and the team left to fill", () => {
    const { settings, skipped } = draftSettings([
      { path: "/r/portal", url: "https://dev.azure.com/contoso/Web/_git/portal" },
      { path: "/r/portal-2", url: "https://dev.azure.com/contoso/Web/_git/portal" },
      { path: "/r/api", url: "git@github.com:contoso/fleet-api.git" },
      { path: "/r/x", url: "https://gitlab.com/a/b" },
    ]);
    expect(settings.repos).toEqual([
      { source: "azure-devops", organization: "contoso", project: "Web", repo: "portal", team: "", clone: "/r/portal" },
      { source: "github", repo: "contoso/fleet-api", team: "" },
    ]);
    expect(skipped).toEqual(["/r/x"]);
    // Not usable until every repo has a team.
    expect(checkSettings(settings)).toContain('repo 1 needs "team": the team\'s name as in people\'s profiles');
  });

  it("drafts one entry per Azure DevOps project, all its repos, team left to fill", () => {
    expect(projectDraft("contoso", [{ name: "Web", state: "wellFormed" }, { name: "Old", state: "deleting" }, { name: "Apps" }]).repos).toEqual([
      { source: "azure-devops", organization: "contoso", project: "Apps", repo: "*", team: "" },
      { source: "azure-devops", organization: "contoso", project: "Web", repo: "*", team: "" },
    ]);
  });

  it("finds clones a few folders down and stops at each clone", () => {
    const root = mkdtempSync(join(tmpdir(), "cvh-find-"));
    const make = (dir: string, url: string) => {
      mkdirSync(dir, { recursive: true });
      execFileSync("git", ["init", "-q", dir]);
      execFileSync("git", ["-C", dir, "remote", "add", "origin", url]);
    };
    make(join(root, "work", "portal"), "https://dev.azure.com/contoso/Web/_git/portal");
    make(join(root, "oss", "api"), "https://github.com/contoso/fleet-api");
    make(join(root, "oss", "api", "nested"), "https://github.com/contoso/inner");
    const found = findClones(root).map((c: { url: string }) => c.url).sort();
    expect(found).toEqual(["https://dev.azure.com/contoso/Web/_git/portal", "https://github.com/contoso/fleet-api"]);
  });
});

describe("the kit's zip", () => {
  it("holds the skill folder with both files, unchanged", async () => {
    const { zip } = await import("../../scripts/make-kit-zip.mjs");
    const { inflateRawSync } = await import("node:zlib");
    const data = Buffer.from("hello, kit\n".repeat(20));
    const z: Buffer = zip([{ name: "delivery-data/SKILL.md", data }]);
    expect(z.readUInt32LE(0)).toBe(0x04034b50);
    const nameLen = z.readUInt16LE(26);
    expect(z.subarray(30, 30 + nameLen).toString()).toBe("delivery-data/SKILL.md");
    const packed = z.subarray(30 + nameLen, 30 + nameLen + z.readUInt32LE(18));
    expect(inflateRawSync(packed).equals(data)).toBe(true);
  });

});

describe("production deployments (decision 229, plan row K2)", () => {
  const deploys = {
    repos: [{ team: "Heron", repo: "o/api" }],
    list: [
      { team: "Heron", repo: "o/api", at: "2026-11-03T12:00:00Z", ok: true },
      { team: "Heron", repo: "o/api", at: "2026-11-04T12:00:00Z", ok: false },
      { team: "Heron", repo: "o/api", at: "2026-11-05T12:00:00Z", ok: true },
      { team: "Heron", repo: "o/api", at: "2026-11-06T12:00:00Z", ok: true },
    ],
  };

  it("counts deployments, the share that failed, and lead time from first commit to the next good deployment", () => {
    const [row] = teamWeekRows([
      pr("Heron", "2026-11-03T10:00:00Z", { repo: "o/api", firstCommitAt: "2026-11-02T12:00:00Z" }),
      pr("Heron", "2026-11-04T10:00:00Z", { repo: "o/api", firstCommitAt: "2026-11-03T10:00:00Z" }),
      pr("Heron", "2026-11-07T10:00:00Z", { repo: "o/api", firstCommitAt: "2026-11-06T10:00:00Z" }),
    ], ["Heron"], "2026-11-02", "2026-11-08", deploys);
    // 24 hours, then 50 (the failed deploy on the 4th doesn't count, the good one on the 5th does); the last PR isn't out yet.
    expect(row).toMatchObject({ deploys: 4, change_failure_rate: 0.25, lead_time_hours_median: 37 });
  });

  it("leaves the three empty for a team with no production, and gives 0 deployments in a quiet week", () => {
    const rows = teamWeekRows([], ["Heron", "Wren"], "2026-11-09", "2026-11-15", deploys);
    expect(rows[0]).toMatchObject({ team_key: "Heron", deploys: 0, change_failure_rate: null, lead_time_hours_median: null });
    expect(rows[1]).toMatchObject({ team_key: "Wren", deploys: null, change_failure_rate: null, lead_time_hours_median: null });
    expect(teamWeekRows([], ["Heron"], "2026-11-02", "2026-11-08")[0]).toMatchObject({ deploys: null });
  });

  it("reads how a deployment ended on GitHub and on Azure Pipelines", () => {
    expect(githubOutcome([{ state: "inactive", created_at: "2026-11-05T00:00:00Z" }, { state: "success", created_at: "2026-11-03T00:00:00Z" }, { state: "in_progress", created_at: "2026-11-02T00:00:00Z" }]))
      .toEqual({ at: "2026-11-03T00:00:00Z", ok: true });
    expect(githubOutcome([{ state: "failure", created_at: "2026-11-03T00:00:00Z" }])).toEqual({ at: "2026-11-03T00:00:00Z", ok: false });
    expect(githubOutcome([{ state: "queued", created_at: "2026-11-03T00:00:00Z" }])).toBeNull();
    expect(azureOutcome({ result: "succeeded", finishTime: "2026-11-03T00:00:00Z" })).toEqual({ at: "2026-11-03T00:00:00Z", ok: true });
    expect(azureOutcome({ result: "failed", finishTime: "2026-11-03T00:00:00Z" })).toEqual({ at: "2026-11-03T00:00:00Z", ok: false });
    expect(azureOutcome({ result: "canceled", finishTime: "2026-11-03T00:00:00Z" })).toBeNull();
    expect(azureOutcome({ result: "succeeded" })).toBeNull();
  });

  it("takes production and prod by default, or the settings' own names, and checks them", () => {
    expect([...productionNames({})]).toEqual(["production", "prod"]);
    expect([...productionNames({ production: [" Live "] })]).toEqual(["live"]);
    const names = productionNames({});
    for (const env of ["production", "Prod", "billing-api-prod", "shared-infrastructure-prod", "app_production"]) expect(isProduction(env, names)).toBe(true);
    for (const env of ["billing-api-dev", "preprod", "prod-like", "test"]) expect(isProduction(env, names)).toBe(false);
    expect(checkSettings({ schema: "cvh.delivery-settings/1", production: [], repos: [{ source: "github", repo: "o/r", team: "Wren" }] }))
      .toEqual(['"production" should be a list of environment names, for example ["production"]']);
  });
});

