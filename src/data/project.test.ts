import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, SAMPLE_RESPONSES, type Response } from "@/data/assessment";
import type { RepoActivityDay, Surface, ToolActivityDay } from "@/data/canonical";
import { EMPTY_COSTS } from "@/data/costs";
import { addDemo, DEMO_PROJECTS, hasDemo, removeDemo } from "@/data/demo";
import { parseHubJson, parseNdjson, teamPack } from "@/data/files";
import {
  cleanRepo, creditsRange, MIN_MERGED_PRS, parseRepos, projectBoard, projectNumbers, removeProject, rosterEntries, rosterLogins, saveProject, type ProjectInput,
} from "@/data/project";
import { readUsageLines } from "@/data/read-usage";
import type { Scope } from "@/data/scope";

const days = (login: string, surfaces: Surface[], n: number, end = "2026-11-27", credits: number | null = 2): ToolActivityDay[] =>
  Array.from({ length: n }, (_, i) => ({
    person_key: login, tool: "github-copilot", surfaces, credits_used: credits, vendor_phase: null,
    date: new Date(Date.parse(`${end}T00:00:00Z`) - i * 86_400_000).toISOString().slice(0, 10),
  }));
const repoDays = (repo: string, n: number, over: Partial<RepoActivityDay> = {}, end = "2026-11-27"): RepoActivityDay[] =>
  Array.from({ length: n }, (_, i) => ({
    repo_key: repo, tool: "github-copilot", date: new Date(Date.parse(`${end}T00:00:00Z`) - i * 86_400_000).toISOString().slice(0, 10),
    prs_merged: 2, prs_merged_ai_authored: 1, prs_merged_ai_reviewed: 0, prs_created_by_agent: 1,
    min_to_merge_median: 300, min_ready_to_first_review_median: 120, min_ready_to_first_review_p90: 600, review_prs: 2, ...over,
  }));
const project = (members: string[], repos = ["acme-sample/app"], id = "project:p"): Scope => ({ id, kind: "project", name: id.slice(8), members, repos });
const five = ["a", "b", "c", "d", "e"];
const input = (over: Partial<ProjectInput> = {}): ProjectInput => {
  const scope = over.scope ?? project(five);
  return {
    scope, scopes: [scope], activity: five.flatMap((h) => days(h, ["completion"], 3)), repoActivity: repoDays("acme-sample/app", 28),
    records: [], handleSuffix: "", handleLinks: [], floor: 5, ...over,
  };
};

describe("repositories and roster as the lead types them", () => {
  it("reads owner/name and GitHub addresses, and names what it can't read", () => {
    expect(cleanRepo("https://github.com/Acme-Sample/App.git")).toBe("acme-sample/app");
    expect(parseRepos("acme-sample/app, acme-sample/app\nnot a repo/x/y/z\nacme/api")).toEqual({ repos: ["acme-sample/app", "acme/api"], rejected: ["not a repo/x/y/z"] });
  });

  it("reads Azure DevOps repositories as the delivery file names them: organisation/project/repository", () => {
    expect(cleanRepo("example-org/Birds/osprey-api")).toBe("example-org/birds/osprey-api");
    expect(cleanRepo("https://dev.azure.com/example-org/Big%20Birds/_git/osprey-api")).toBe("example-org/big birds/osprey-api");
    expect(cleanRepo("https://example-org.visualstudio.com/Birds/_git/osprey-web?path=/x")).toBe("example-org/birds/osprey-web");
    expect(cleanRepo("https://user@dev.azure.com/example-org/Birds/_git/osprey-api")).toBe("example-org/birds/osprey-api");
    // A project name with a space stays one repository: only lines and commas separate them.
    expect(parseRepos("example-org/Big Birds/osprey-api\nacme/app, acme/api")).toEqual({ repos: ["example-org/big birds/osprey-api", "acme/app", "acme/api"], rejected: [] });
  });
  it("keeps one entry per person, with a handle, an email or both", () => {
    expect(rosterEntries("a\nB bee@example.com\ncee@example.com\nnot an email@")).toEqual(["a", "b bee@example.com", "cee@example.com", "not", "an"]);
  });
  it("matches usage logins on handle, handle ending, pairing, or a profile with the same email", () => {
    const who = rosterLogins(["a", "b_acme", "c@example.com", "d"], ["a", "b_acme", "c-gh", "x", "y"], [{ handle: "c-gh", email: "c@example.com" }], "_acme", [{ login: "y", handle: "d" }]);
    expect([...who]).toEqual([["a", 0], ["b_acme", 1], ["c-gh", 2], ["y", 3]]);
  });
  it("saves a project, keeps its starting point while its repositories stay, and removes it", () => {
    const base = { start: "2026-10-01", end: "2026-10-28", setOn: "x", values: {} };
    let s = saveProject([], { name: "Kestrel", repos: ["a/b"], members: five });
    s = s.map((x) => ({ ...x, baseline: base }));
    expect(saveProject(s, { id: "project:kestrel", name: "Kestrel", repos: ["a/b"], members: ["a"] })[0].baseline).toBe(base);
    expect(saveProject(s, { id: "project:kestrel", name: "Kestrel", repos: ["a/c"], members: ["a"] })[0].baseline).toBeUndefined();
    expect(removeProject(s, "project:kestrel")).toEqual([]);
  });
});

describe("projectBoard (ADR-0039, ADR-0044)", () => {
  it("shows nothing while the roster has fewer people than the Circle's N, and says how many", () => {
    const b = projectBoard(input({ scope: project(["a", "b", "c", "d"]) }));
    expect(b).toMatchObject({ ok: false, roster: 4, floor: 5, now: null });
    expect(projectBoard(input({ scope: project(["a", "b"]), floor: 2 })).ok).toBe(true);
  });
  it("works out merged pull requests per active person a week from the project's repositories only", () => {
    const b = projectBoard(input({ repoActivity: [...repoDays("acme-sample/app", 28), ...repoDays("other/repo", 28, { prs_merged: 50 })] }));
    // 56 merged in 28 days, 5 active people, 4 weeks.
    expect(b.now).toMatchObject({ merged: 56, active: 5, prsPerPerson: { ok: true, value: 2.8 } });
    expect(b.now!.agentShare).toEqual({ ok: true, value: 0.5 });
    expect(b.now!.firstReview).toEqual({ ok: true, value: { median: 2, p90: 10 } });
    expect(b.reposLoaded).toEqual(["acme-sample/app"]);
  });
  it("needs N active people for the per-person number and 20 merged pull requests for the shares", () => {
    const b = projectBoard(input({ activity: ["a", "b", "c"].flatMap((h) => days(h, ["completion"], 3)), repoActivity: repoDays("acme-sample/app", 5) }));
    expect(b.now!.prsPerPerson).toEqual({ ok: false, reason: "too-few-people" });
    expect(b.now!.agentShare).toEqual({ ok: false, reason: "too-few-prs" });
    expect(b.now!.firstReview).toEqual({ ok: false, reason: "too-few-prs" });
    expect(b.phases).toEqual({ ok: false, reason: "too-few-people" });
    expect(MIN_MERGED_PRS).toBe(20);
  });
  it("never reads a missing count as zero", () => {
    const n = projectNumbers(repoDays("r/r", 28, { prs_merged: null, prs_merged_ai_authored: null, min_ready_to_first_review_median: null }), 5, "2026-11-27", 5);
    expect(n.prsPerPerson).toEqual({ ok: false, reason: "no-data" });
    expect(n.agentShare).toEqual({ ok: false, reason: "no-data" });
    expect(n.firstReview).toEqual({ ok: false, reason: "no-data" });
  });
  it("counts each person once at their highest phase, as counts only", () => {
    const b = projectBoard(input({ activity: [...days("a", ["cli"], 3), ...days("b", ["ide_agent"], 3), ...["c", "d", "e"].flatMap((h) => days(h, ["completion"], 3))] }));
    expect(b.phases).toEqual({ ok: true, value: { counts: { 0: 0, 1: 3, 2: 1, 3: 1, 4: 0 }, median: 1, people: 5 } });
  });
  it("gives credits as a range: low = people on no other project, high = everyone, about = split equally", () => {
    expect(creditsRange([5, 6, 7, 8, 9].map((c) => ({ credits: c, projects: 1 })), 5)).toEqual({ low: 35, expected: 35, high: 35, shared: 0 });
    const ten = Array.from({ length: 10 }, (_, i) => ({ credits: 10, projects: i < 5 ? 2 : 1 }));
    expect(creditsRange(ten, 5)).toEqual({ low: 50, expected: 75, high: 100, shared: 5 });
  });
  it("shows only 'about' when fewer than N people are shared, or fewer than N are not: the difference would be their credits (PR #60 review)", () => {
    const p = project(five);
    const other = project(["a", "b", "x", "y", "z"], ["acme-sample/other"], "project:other");
    const b = projectBoard(input({ scope: p, scopes: [p, other] }));
    // Each person: 3 days of 2 credits = 6. a and b are on two projects.
    expect(b.credits).toEqual({ ok: true, value: { low: null, expected: 24, high: null, shared: null } });
    expect(creditsRange([{ credits: 9, projects: 2 }, ...[1, 2, 3, 4, 5].map((c) => ({ credits: c, projects: 1 }))], 5)).toEqual({ low: null, expected: 19.5, high: null, shared: null });
    expect(creditsRange([{ credits: 9, projects: 1 }, ...[1, 2, 3, 4, 5].map((c) => ({ credits: c, projects: 2 }))], 5)).toMatchObject({ low: null, high: null });
  });
  it("names how many on the roster are in the usage export only from N, so no one can be checked one by one (PR #60 review)", () => {
    expect(projectBoard(input({ scope: project(["a"]) })).matched).toBeNull();
    expect(projectBoard(input({ activity: ["a", "b", "c"].flatMap((h) => days(h, ["completion"], 3)) })).matched).toBeNull();
    expect(projectBoard(input()).matched).toBe(5);
  });
  it("has no credits when the export gives none", () => {
    expect(projectBoard(input({ activity: five.flatMap((h) => days(h, ["completion"], 3, undefined, null)) })).credits).toEqual({ ok: false, reason: "no-data" });
  });
  it("sets a starting point from the project's first 28 days, once, and compares with it", () => {
    const repo = [...repoDays("acme-sample/app", 28, { prs_merged: 1, prs_merged_ai_authored: 0 }, "2026-09-30"), ...repoDays("acme-sample/app", 28, {}, "2026-11-27")];
    const act = five.flatMap((h) => [...days(h, ["completion"], 3, "2026-09-30"), ...days(h, ["completion"], 3)]);
    const b = projectBoard(input({ activity: act, repoActivity: repo }));
    expect(b.newBaseline).toMatchObject({ start: "2026-09-03", end: "2026-09-30", values: { people: 5, prs_per_person: 1.4, agent_share: 0, first_review_h: 2 } });
    const kept = projectBoard(input({ activity: act, repoActivity: repo, scope: { ...project(five), baseline: b.newBaseline! } }));
    expect(kept.newBaseline).toBeNull();
    expect(kept.baseline).toBe(b.newBaseline);
  });
});

describe("the demo's projects", () => {
  it("adds two projects with repository days, shows numbers, and leaves nothing behind", () => {
    const empty = { records: [] as Response[], metrics: [], costs: EMPTY_COSTS, activity: [] as ToolActivityDay[], scopes: [] as Scope[], repoActivity: [] as RepoActivityDay[], settings: DEFAULT_SETTINGS, handleLinks: [] };
    const on = addDemo(empty);
    expect(on.scopes.filter((s) => s.kind === "project").map((s) => s.name)).toEqual(DEMO_PROJECTS.map((p) => p.name));
    const scope = on.scopes.find((s) => s.id === "project:checkout-revamp")!;
    const b = projectBoard({ scope, scopes: on.scopes, activity: on.activity, repoActivity: on.repoActivity, records: on.records, handleSuffix: "", handleLinks: [], floor: 5 });
    expect(b.ok && b.now?.prsPerPerson.ok && b.now.agentShare.ok && b.now.firstReview.ok && b.phases.ok && b.credits.ok).toBe(true);
    expect(b.credits.ok && b.credits.value).toMatchObject({ low: null, high: null });
    const off = removeDemo({ ...on, scopes: on.scopes.map((s) => (s.id === scope.id ? { ...s, baseline: b.newBaseline! } : s)) });
    expect(off.scopes).toEqual([]);
    expect(off.repoActivity).toEqual([]);
    expect(hasDemo(off)).toBe(false);
    expect(SAMPLE_RESPONSES.length).toBeGreaterThan(0);
  });
});

describe("test-data/project-board", () => {
  const read = (f: string) => readFileSync(new URL(`../../test-data/${f}`, import.meta.url), "utf8");
  it("reads the repository report apart from user lines, and fills the board for Osprey", () => {
    const repo = parseNdjson(read("project-board/repos-sample-org-aug-nov.ndjson"));
    expect(repo.lines).toHaveLength(0);
    const r = readUsageLines(repo.lines, repo.skipped, repo.repos);
    expect(new Set(r.repos.map((d) => d.repo_key))).toEqual(new Set(["sample-org/osprey-app", "sample-org/osprey-api", "sample-org/kestrel-web"]));
    const usage = ["team-board/usage-osprey-september.ndjson", "team-board/usage-osprey-october-november.ndjson"].flatMap((f) => { const p = parseNdjson(read(f)); return readUsageLines(p.lines, p.skipped).activity; });
    const scope = project(rosterEntries(read("project-board/roster-osprey.txt")), ["sample-org/osprey-app", "sample-org/osprey-api"], "project:osprey");
    const b = projectBoard({ scope, scopes: [scope], activity: usage, repoActivity: r.repos, records: [], handleSuffix: "", handleLinks: [], floor: 5 });
    // The README's numbers.
    expect(b).toMatchObject({ ok: true, roster: 5, matched: 5, reposLoaded: ["sample-org/osprey-api", "sample-org/osprey-app"] });
    expect(b.now).toMatchObject({ start: "2026-10-31", end: "2026-11-27", active: 5, merged: 140, prsPerPerson: { ok: true, value: 7 }, firstReview: { ok: true, value: { median: 3.5, p90: 13 } } });
    expect(b.now!.agentShare.ok && Math.round(b.now!.agentShare.value * 100)).toBe(37);
    expect(b.newBaseline).toMatchObject({ start: "2026-08-28", end: "2026-09-24", values: { people: 5, prs_per_person: 5, agent_share: 0.14, first_review_h: 3 } });
    expect(b.phases).toEqual({ ok: true, value: { counts: { 0: 0, 1: 2, 2: 1, 3: 1, 4: 1 }, median: 2, people: 5 } });
    expect(b.credits).toEqual({ ok: true, value: { low: 100, expected: 100, high: 100, shared: 0 } });
    // A second project with sage-lead-sample on it opens the range (README step 4).
    const kestrel = project(rosterEntries("sage-lead-sample\nowl-dev-sample\njay-dev-sample\nwren-dev-sample\nlark-dev-sample"), ["sample-org/kestrel-web"], "project:kestrel");
    const two = projectBoard({ scope, scopes: [scope, kestrel], activity: usage, repoActivity: r.repos, records: [], handleSuffix: "", handleLinks: [], floor: 5 });
    expect(two.credits).toEqual({ ok: true, value: { low: null, expected: 90, high: null, shared: null } });
    // Kestrel has only one person in the usage export: under 5, no phases or per-person number.
    const k = projectBoard({ scope: kestrel, scopes: [scope, kestrel], activity: usage, repoActivity: r.repos, records: [], handleSuffix: "", handleLinks: [], floor: 5 });
    expect(k.ok && k.now!.prsPerPerson).toEqual({ ok: false, reason: "too-few-people" });
    expect(k.phases).toEqual({ ok: false, reason: "too-few-people" });
  });
  it("carries repository days in the team pack", () => {
    const d = repoDays("acme-sample/app", 2);
    const pack = JSON.parse(JSON.stringify(teamPack([], [], DEFAULT_SETTINGS, [], undefined, { repoActivity: d, scopes: [project(["a b@example.com"])] })));
    const back = parseHubJson(pack, "x");
    expect(back.repoActivity).toEqual(d);
    expect(back.scopes?.[0].members).toEqual(["a b@example.com"]);
  });
});

describe("the starting point waits for both files", () => {
  it("is not set from the repository report alone", () => {
    const b = projectBoard(input({ activity: [] }));
    expect(b.newBaseline).toBeNull();
    expect(b.now!.agentShare.ok).toBe(true);
  });
});

describe("the credit price for a project's money line (B3b)", () => {
  it("uses the one price typed for teams, and none when teams typed different prices", async () => {
    const { projectCreditPrice } = await import("@/data/project");
    expect(projectCreditPrice({ currency: "EUR", teams: {} })).toBeNull();
    expect(projectCreditPrice({ currency: "EUR", teams: { A: { creditPrice: 0.04 }, B: { paidSeats: 3 }, C: { creditPrice: 0.04 } } })).toBe(0.04);
    expect(projectCreditPrice({ currency: "EUR", teams: { A: { creditPrice: 0.04 }, B: { creditPrice: 0.05 } } })).toBeNull();
    expect(projectCreditPrice({ currency: "EUR", teams: { A: { creditPrice: 0 } } })).toBeNull();
  });
});

describe("OUT-01 from the delivery file when no repository report covers the project (B3b, decision 203)", () => {
  const week = (repo: string | null, week_start: string, prs: number) => ({
    team_key: "Platform", repo_key: repo, week_start, prs_merged: prs, pr_size_median: null, pr_size_p90: null, review_hours_median: null, review_hours_p90: null,
    lead_time_hours_median: null, deploys: null, change_failure_rate: null, rework_rate: null, incidents: null, vuln_fix_days_median: null, share_new_work: null, reviews_per_reviewer: null, prs_unreviewed: null,
  });
  // Eight Mondays: 2026-10-05 to 2026-11-23. The last 4 weeks end on Sunday 2026-11-29.
  const mondays = Array.from({ length: 8 }, (_, i) => new Date(Date.parse("2026-10-05T00:00:00Z") + i * 7 * 86_400_000).toISOString().slice(0, 10));
  const delivery = [...mondays.map((m, i) => week("Acme-Sample/App", m, i < 4 ? 5 : 10)), ...mondays.map((m) => week(null, m, 99)), week("other/repo", mondays[7], 50)];
  const activity = five.flatMap((h) => [...days(h, ["completion"], 3, "2026-11-27"), ...days(h, ["completion"], 3, "2026-10-30")]);

  it("counts merged PRs in the project's repositories per person on the roster a week, now and at the start", async () => {
    const b = projectBoard(input({ repoActivity: [], activity, delivery }));
    expect(b.fromDelivery).toMatchObject({ from: "2026-11-02", to: "2026-11-29", prs: 40, active: 5, perPerson: { ok: true, value: 2 } });
    expect(b.fromDelivery?.start).toEqual({ from: "2026-10-05", to: "2026-11-01", perPerson: 1 });
  });
  it("needs 20 merged PRs and N people, and steps aside when GitHub's repository report is loaded", async () => {
    const few = delivery.map((r) => ({ ...r, prs_merged: r.repo_key ? 1 : 99 }));
    expect(projectBoard(input({ repoActivity: [], activity, delivery: few })).fromDelivery?.perPerson).toEqual({ ok: false, reason: "too-few-prs" });
    const four = activity.filter((d) => d.person_key !== "e");
    expect(projectBoard(input({ repoActivity: [], activity: four, delivery })).fromDelivery?.perPerson).toEqual({ ok: false, reason: "too-few-people" });
    expect(projectBoard(input({ activity, delivery })).fromDelivery).toBeNull();
  });
});
