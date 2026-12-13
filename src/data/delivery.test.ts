import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseCsv } from "@/lib/csv";
import { DELIVERY_COLUMNS, deliveryAdapter, describeDelivery, isDeliveryCsv, mergeDelivery, mondayOf, projectReviewAndSize, reviewAndSize } from "@/data/delivery";
import type { DeliveryRecord } from "@/data/canonical";

const csv = (text: string) => parseCsv(text);
const row = (team: string, week: string, v: Partial<DeliveryRecord> = {}): DeliveryRecord => ({
  team_key: team, repo_key: null, week_start: week, prs_merged: null, pr_size_median: null, pr_size_p90: null, review_hours_median: null, review_hours_p90: null,
  lead_time_hours_median: null, deploys: null, change_failure_rate: null, rework_rate: null, incidents: null, vuln_fix_days_median: null,
  share_new_work: null, reviews_per_reviewer: null, prs_unreviewed: null, ...v,
});

describe("delivery file", () => {
  it("is told apart from a profiles CSV by its header", () => {
    expect(isDeliveryCsv(csv("team_key,week_start,prs_merged\nHeron,2026-11-02,4"))).toBe(true);
    expect(isDeliveryCsv(csv("name,role,team\nA,Developer,Heron"))).toBe(false);
    expect(isDeliveryCsv([])).toBe(false);
  });

  it("reads the template's columns, keeps empty cells null and never turns them into 0", () => {
    const res = deliveryAdapter.read(csv(`${DELIVERY_COLUMNS.join(",")}\nHeron,org/Birds/web,2026-11-02,12,140,600,5.5,30,,,,,,,,1.5`));
    expect(res.delivery).toEqual([row("Heron", "2026-11-02", { repo_key: "org/Birds/web", prs_merged: 12, pr_size_median: 140, pr_size_p90: 600, review_hours_median: 5.5, review_hours_p90: 30, reviews_per_reviewer: 1.5 })]);
    expect(res.warnings).toEqual({});
  });

  it("loads unknown columns with a warning (AT-12) and skips rows without a team or a real day", () => {
    const res = deliveryAdapter.read(csv("team_key,week_start,prs_merged,notes\nHeron,2026-11-02,3,x\n,2026-11-02,4,\nHeron,2026-13-01,1,"));
    expect(res.delivery).toHaveLength(1);
    expect(res.warnings).toEqual({ "unknown column: notes": 1, "skipped: a row without a team": 1, "skipped: a row without a real week_start (YYYY-MM-DD)": 1 });
  });

  it("nulls values that can't be right for their column, with a reason", () => {
    const res = deliveryAdapter.read(csv("team_key,week_start,prs_merged,pr_size_median,rework_rate\nHeron,2026-11-02,2.5,-3,25"));
    expect(res.delivery![0]).toMatchObject({ prs_merged: null, pr_size_median: null, rework_rate: null });
    expect(Object.keys(res.warnings)).toEqual(["not a whole number in prs_merged", "not a number of 0 or more in pr_size_median", "a share above 1 in rework_rate (write 0.25 for 25%)"]);
  });

  it("moves a week_start that isn't a Monday to its Monday, and keeps the later of two rows for the same week", () => {
    expect(mondayOf("2026-11-08")).toBe("2026-11-02");
    expect(mondayOf("2026-11-02")).toBe("2026-11-02");
    const res = deliveryAdapter.read(csv("team_key,week_start,prs_merged\nHeron,2026-11-04,3\nheron ,2026-11-02,5"));
    expect(res.delivery).toEqual([row("heron", "2026-11-02", { prs_merged: 5 })]);
    expect(Object.keys(res.warnings)).toEqual(["week_start not a Monday: counted in the week it falls in", "the same team, repo and week twice: the later row is kept"]);
  });

  it("merges a newer file over an older one by team and week, whatever the team's case", () => {
    const merged = mergeDelivery([row("Heron", "2026-11-02", { prs_merged: 1 }), row("Heron", "2026-11-09", { prs_merged: 2 })], [row("HERON", "2026-11-09", { prs_merged: 9 })]);
    expect(merged.map((r) => r.prs_merged)).toEqual([1, 9]);
    expect(describeDelivery(merged)).toBe("delivery data for 1 team, 2 weeks");
  });

  it("keeps one row per repo: two repos of a team in the same week are two rows, and the tile counts both (decision 194)", () => {
    const a = row("Heron", "2026-11-02", { repo_key: "org/p/web", prs_merged: 15, review_hours_median: 4 });
    const b = row("Heron", "2026-11-02", { repo_key: "org/p/api", prs_merged: 6, review_hours_median: 10 });
    const merged = mergeDelivery([a], [b]);
    expect(merged).toHaveLength(2);
    expect(describeDelivery(merged)).toBe("delivery data for 1 team, 2 repos, 1 week");
    expect(reviewAndSize(merged, ["Heron"])).toMatchObject({ prs: 21, review: { median: 7 } });
    // A team total for the same week wins over its repo rows, so nothing counts twice.
    const total = row("Heron", "2026-11-02", { prs_merged: 21, review_hours_median: 5 });
    expect(reviewAndSize([...merged, total], ["Heron"])).toMatchObject({ prs: 21, review: { median: 5 } });
  });

  it("reads the per-repo test file as the README says", () => {
    const res = deliveryAdapter.read(csv(readFileSync("test-data/delivery-data/delivery-osprey-by-repo.csv", "utf8")));
    expect(Object.keys(res.warnings)).toEqual([]);
    expect(describeDelivery(res.delivery!)).toBe("delivery data for 1 team, 2 repos, 4 weeks");
    expect(reviewAndSize(res.delivery!, ["Osprey"])).toMatchObject({ prs: 30, review: { median: 9, p90: 40 }, size: { median: 125, p90: 550 } });
  });
});

describe("time to first review, with PR size (OUT-03, OUT-04)", () => {
  const weeks = ["2026-10-12", "2026-10-19", "2026-10-26", "2026-11-02", "2026-11-09"];
  const heron = weeks.map((w, i) => row("Heron", w, { prs_merged: 6, review_hours_median: [100, 4, 6, 5, 8][i], review_hours_p90: [200, 20, 30, 24, 40][i], pr_size_median: [999, 120, 80, 100, 140][i], pr_size_p90: [999, 400, 300, 500, 600][i] }));

  it("covers the latest 4 weeks and takes the median of the weekly values (ADR-0051)", () => {
    const r = reviewAndSize(heron, ["Heron"])!;
    expect(r).toMatchObject({ from: "2026-10-19", to: "2026-11-09", prs: 24, fewPrs: false, missing: [] });
    expect(r.review).toEqual({ median: 5.5, p90: 27 });
    expect(r.size).toEqual({ median: 110, p90: 450 });
  });

  it("shows no review time under 20 merged PRs (spec section 8, rule 1), and still shows PR size", () => {
    const r = reviewAndSize(heron.map((x) => ({ ...x, prs_merged: 4 })), ["Heron"])!;
    expect(r).toMatchObject({ prs: 16, fewPrs: true, review: null });
    expect(r.size?.median).toBe(110);
  });

  it("adds up merged PRs without review in the 4 weeks, with the same 20-PR rule, and none when the file has no count", () => {
    const counted = heron.map((x, i) => ({ ...x, prs_unreviewed: [6, 1, 0, 2, 3][i] }));
    expect(reviewAndSize(counted, ["Heron"])!.unreviewed).toBe(6);
    expect(reviewAndSize(counted.map((x) => ({ ...x, prs_merged: 4 })), ["Heron"])!.unreviewed).toBeNull();
    expect(reviewAndSize(heron, ["Heron"])!.unreviewed).toBeNull();
  });

  it("shows no merged-without-review count when a week in the 4 lacks it, or when it is more than were merged", () => {
    const part = heron.map((x, i) => ({ ...x, prs_unreviewed: i === 3 ? null : 1 }));
    expect(reviewAndSize(part, ["Heron"])!.unreviewed).toBeNull();
    const tooMany = heron.map((x) => ({ ...x, prs_unreviewed: 7 }));
    expect(reviewAndSize(tooMany, ["Heron"])!.unreviewed).toBeNull();
  });

  it("treats a missing PR count as not enough, never as 0", () => {
    const r = reviewAndSize(heron.map((x) => ({ ...x, prs_merged: null })), ["Heron"])!;
    expect(r).toMatchObject({ prs: null, fewPrs: true, review: null });
  });

  it("counts the weeks of every team in 'Small teams combined' together", () => {
    const wren = ["2026-11-02", "2026-11-09"].map((w) => row("Wren", w, { prs_merged: 2, review_hours_median: 50, pr_size_median: 10 }));
    const r = reviewAndSize([...heron, ...wren], ["Heron", "Wren"])!;
    expect(r.prs).toBe(28);
    expect(r.review?.median).toBe(7);
    expect(r.missing).toEqual([]);
    expect(reviewAndSize(heron, ["Kite"])).toBeNull();
  });

  it("shows no number for a combined row when one of its teams has no rows, so no small team shows alone (ADR-0044)", () => {
    const r = reviewAndSize(heron, ["Heron", "Kite"])!;
    expect(r).toMatchObject({ prs: null, review: null, size: null, missing: ["Kite"] });
  });

  it("counts a team whose rows are all older than the 4 weeks as missing too", () => {
    const old = [row("Kite", "2026-09-07", { prs_merged: 9, review_hours_median: 1, pr_size_median: 5 })];
    expect(reviewAndSize([...heron, ...old], ["Heron", "Kite"])).toMatchObject({ review: null, size: null, missing: ["Kite"] });
  });
});

describe("projectReviewAndSize", () => {
  const file = deliveryAdapter.read(parseCsv(readFileSync("test-data/delivery-data/delivery-osprey-by-repo.csv", "utf8"))).delivery!;

  it("reads the rows of the project's repositories, whatever the case, as in test-data/project-board/README.md", () => {
    const r = projectReviewAndSize(file, ["example-org/birds/osprey-api", "example-org/birds/osprey-web"])!;
    expect(r).toMatchObject({ from: "2026-11-02", to: "2026-11-23", prs: 30, fewPrs: false, review: { median: 9, p90: 40 }, size: { median: 125, p90: 550 }, missing: [] });
  });

  it("hides review times under 20 merged PRs and counts only the project's repositories", () => {
    const r = projectReviewAndSize(file, ["example-org/birds/osprey-api"])!;
    expect(r).toMatchObject({ prs: 12, fewPrs: true, review: null, size: { median: 100, p90: 500 } });
  });

  it("can't use team totals without a repository, and is null with none of the project's repositories", () => {
    expect(projectReviewAndSize([row("Heron", "2026-11-02", { prs_merged: 30, review_hours_median: 5 })], ["org/web"])).toBeNull();
    expect(projectReviewAndSize(file, ["other/repo"])).toBeNull();
  });
});
