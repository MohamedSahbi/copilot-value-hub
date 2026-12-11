import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { extractFluency, parseHubJson, parseNdjson, summarizeMetrics } from "@/data/files";
import { sameExport } from "@/data/fluency";
import { combineSmallTeams, groupFloor } from "@/data/floors";
import { DEFAULT_SETTINGS } from "@/data/assessment";
import { readUsageLines } from "@/data/read-usage";
import { phaseNotes } from "@/data/usage-notes";
import { roster } from "@/data/roster";

// The hand-check files in test-data/numbers-and-privacy/ (step 5b) read as their README says.
const dir = new URL("../../test-data/numbers-and-privacy/", import.meta.url);
const json = (f: string) => JSON.parse(readFileSync(new URL(f, dir), "utf8")) as unknown;

describe("test-data/numbers-and-privacy", () => {
  it("the two Fluency files are two machines, not the same export", () => {
    const work = extractFluency(json("fluency-work-laptop.json"), "fluency-work-laptop.json");
    const home = extractFluency(json("fluency-home-laptop.json"), "fluency-home-laptop.json");
    expect(work.categories?.map((c) => c.stage)).toEqual(home.categories?.map((c) => c.stage));
    expect(work.generatedAt).toBeUndefined();
    expect(sameExport(work, home)).toBe(false);
  });
  it("the cost-only packs keep their costs and currencies", () => {
    const eur = parseHubJson(json("team-pack-costs-only-eur.json"), "t");
    const usd = parseHubJson(json("team-pack-costs-only-usd.json"), "t");
    expect(eur.error).toBeUndefined();
    expect(eur.profiles).toEqual([]);
    expect(eur.costs?.currency).toBe("EUR");
    expect(Object.keys(eur.costs?.teams ?? {})).toEqual(["Customer Portal", "Fleet Insights"]);
    expect(usd.costs?.currency).toBe("USD");
  });
  it("the usage file has no credits, and one person has no code generations", () => {
    const rows = summarizeMetrics(parseNdjson(readFileSync(new URL("usage-customer-portal-no-credits.ndjson", dir), "utf8")).lines);
    expect(rows.map((r) => r.login).sort()).toEqual(["dev-lucie-sample", "dev-marek-sample", "dev-radek-sample", "dev-tomas-sample"]);
    expect(rows.every((r) => r.credits === undefined)).toBe(true);
    expect(rows.find((r) => r.login === "dev-radek-sample")).not.toHaveProperty("generations");
  });
  it("the profile file has no handle", () => {
    const res = parseHubJson(json("profile-without-handle.json"), "t");
    expect(res.profiles).toHaveLength(1);
    expect(res.profiles[0].handle).toBeUndefined();
  });
});

// The hand-check files in test-data/landing-and-demo/ read as their README says.
describe("test-data/landing-and-demo", () => {
  const demoDir = new URL("../../test-data/landing-and-demo/", import.meta.url);
  const read = (f: string) => readFileSync(new URL(f, demoDir), "utf8");
  it("has three Team Heron profiles and usage for the same three handles", () => {
    const handles = ["kite-dev-sample", "wren-dev-sample", "lark-lead-sample"];
    for (const h of handles) {
      const res = parseHubJson(JSON.parse(read(`profile-${h}.json`)) as unknown, "t");
      expect(res.error).toBeUndefined();
      expect(res.profiles.map((p) => [p.handle, p.team])).toEqual([[h, "Team Heron"]]);
    }
    const rows = summarizeMetrics(parseNdjson(read("usage-team-heron.ndjson")).lines);
    expect(rows.map((r) => r.login).sort()).toEqual([...handles].sort());
  });
});

describe("test-data/landing-and-demo/sample-profiles-only.json", () => {
  it("holds the demo's people and nothing else, so it shows the board without the demo's usage and costs", async () => {
    const { SAMPLE_RESPONSES } = await import("@/data/assessment");
    const res = parseHubJson(JSON.parse(readFileSync(new URL("../../test-data/landing-and-demo/sample-profiles-only.json", import.meta.url), "utf8")) as unknown, "t");
    expect(res.error).toBeUndefined();
    expect(res.settings).toBeUndefined();
    expect(res.costs).toBeUndefined();
    expect(res.metrics ?? []).toEqual([]);
    expect(res.profiles.map((p) => p.id)).toEqual(SAMPLE_RESPONSES.map((p) => p.id));
    expect(res.profiles.map((p) => p.answers)).toEqual(SAMPLE_RESPONSES.map((p) => p.answers));
  });
});

describe("test-data/small-teams (ADR-0044)", () => {
  const load = (f: string) => parseHubJson(JSON.parse(readFileSync(new URL(`../../test-data/small-teams/${f}`, import.meta.url), "utf8")) as unknown, f);
  it("a department with teams of 12, 9, 3 and 2 combines the two small teams", () => {
    const c = combineSmallTeams(load("department-12-9-3-2.json").profiles, 5);
    expect(c.units.map((u) => u.label)).toEqual(["Ledger", "Checkout", "Small teams combined (2 teams, 5 people)"]);
  });
  it("teams of 12, 9 and 3: the next smallest team joins the combined row (AT-03)", () => {
    const c = combineSmallTeams(load("department-12-9-3.json").profiles, 5);
    expect(c.units.map((u) => u.label)).toEqual(["Routing", "Small teams combined (2 teams, 12 people)"]);
  });
  it("a Circle of two teams of 2 shows nothing", () => {
    expect(combineSmallTeams(load("circle-two-teams-of-two.json").profiles, 5).units).toEqual([]);
  });
  it("the two profile files were shared when the Circle hid teams with fewer than 5 people", () => {
    const shared = ["profile-disputes-1-shared-at-5.json", "profile-disputes-2-shared-at-5.json"].flatMap((f) => load(f).profiles);
    expect(groupFloor({ ...DEFAULT_SETTINGS, minTeam: 3, minDepartment: 3 }, shared)).toBe(5);
  });
});

// The hand-check files in test-data/adapter-layer/ (A0a) read as their README says.
describe("test-data/adapter-layer", async () => {
  const { githubCopilotAdapter } = await import("@/data/adapters/github-copilot");
  const { phasesFor } = await import("@/data/phases");
  const { phaseNotes } = await import("@/data/usage-notes");
  const { ensureBaselines, teamByPerson, teamScopes } = await import("@/data/scope");
  const a0 = new URL("../../test-data/adapter-layer/", import.meta.url);
  const usage = (f: string) => githubCopilotAdapter.read(parseNdjson(readFileSync(new URL(f, a0), "utf8")).lines.map((l) => l.obj));
  it("November classifies each person, and one GitHub label differs", () => {
    const nov = usage("usage-osprey-november.ndjson");
    const res = phasesFor(nov.activity, "2026-11-28");
    expect(Object.fromEntries(res.people.map((p) => [p.person_key, p.phase]))).toEqual({
      "fern-dev-sample": 2, "moss-dev-sample": 1, "pine-dev-sample": 1, "reed-dev-sample": 3, "sage-lead-sample": 4,
    });
    expect(res.mismatches).toBe(1);
    expect(phaseNotes(nov.activity, nov.warnings)).toEqual([
      "GitHub's own phase differs from this hub's for 1 person (GitHub phases, May 2026); this hub's phase is kept",
      "fields this hub doesn't read yet: used_copilot_spaces",
    ]);
  });
  it("the Osprey pack plus November sets a baseline for Osprey", () => {
    const pack = parseHubJson(JSON.parse(readFileSync(new URL("team-pack-osprey-profiles.json", a0), "utf8")), "t");
    expect(pack.profiles).toHaveLength(5);
    const { activity } = usage("usage-osprey-november.ndjson");
    const res = ensureBaselines(teamScopes(pack.profiles, []), activity, teamByPerson(activity, pack.profiles, "", []), 5);
    expect(res.set).toEqual(["Osprey"]);
    expect(res.scopes[0].baseline?.values).toMatchObject({ people: 5, phase_median: 2 });
  });
  it("October adds a person missing from November, so the two cover about two months", () => {
    const oct = summarizeMetrics(parseNdjson(readFileSync(new URL("usage-osprey-october.ndjson", a0), "utf8")).lines);
    expect(oct.map((m) => m.login).sort()).toEqual(["dune-dev-sample", "pine-dev-sample"]);
  });
});

// The hand-check files in test-data/work-email/ (A0b) read as their README says.
describe("test-data/work-email", () => {
  const wd = new URL("../../test-data/work-email/", import.meta.url);
  const load = (f: string) => parseHubJson(JSON.parse(readFileSync(new URL(f, wd), "utf8")), f);
  it("two of three reports match, one on an email only; Snipe is outside", () => {
    const pack = load("team-pack-plover-reports.json");
    const settings = { ...DEFAULT_SETTINGS, ...pack.settings! };
    const records = ["team-pack-plover-reports.json", "profile-kestrel-email-only.json", "profile-gull-handle-and-email.json", "profile-snipe-not-on-list.json"].flatMap((f) => load(f).profiles);
    expect(records.map((r) => r.email)).toEqual([undefined, "kestrel.sample@example.com", "gull.sample@example.com", "snipe.sample@example.com"]);
    const r = roster(records, settings);
    expect(r.shared).toEqual(["kestrel-dev-sample", "gull.sample@example.com"]);
    expect(r.waiting).toEqual(["rail-dev-sample"]);
    expect(r.outside.map((x) => x.handle)).toEqual(["snipe-dev-sample"]);
  });
});

// test-data/agent-edits/ (A0b part 2): agent mode in chat is chat; code review from totals_by_feature.
describe("test-data/agent-edits", () => {
  it("only kite has agent edits, and GitHub's phase agrees for all three", () => {
    const p = parseNdjson(readFileSync(new URL("../../test-data/agent-edits/usage-agent-mode-and-edits.ndjson", import.meta.url), "utf8"));
    expect(Object.fromEntries(summarizeMetrics(p.lines).map((m) => [m.login, [m.usedAgent, m.usedChat]]))).toEqual({
      "wren-dev-sample": [false, true], "kite-dev-sample": [true, true], "lark-dev-sample": [false, false],
    });
    const r = readUsageLines(p.lines, p.skipped);
    expect(phaseNotes(r.activity, r.warnings)).toEqual([]);
  });
});
