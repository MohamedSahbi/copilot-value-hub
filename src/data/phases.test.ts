import { describe, expect, it } from "vitest";
import type { Surface, ToolActivityDay } from "@/data/canonical";
import { githubCohortName, mappingFor, PHASE_MAPPINGS } from "@/data/phase-mappings";
import { classifyPhase, medianPhase, phaseCounts, phasesFor, reach, type Phase } from "@/data/phases";

const END = "2026-11-28";
/** `n` days of one surface, ending `offset` days before the window end. */
function days(surface: Surface, n: number, offset = 0): Pick<ToolActivityDay, "date" | "surfaces">[] {
  return Array.from({ length: n }, (_, i) => ({ date: new Date(Date.parse(`${END}T00:00:00Z`) - (offset + i) * 86_400_000).toISOString().slice(0, 10), surfaces: [surface] }));
}

describe("phase classification, P-01 to P-10 (spec section 4)", () => {
  it.each([
    ["P-01", days("completion", 5), 1],
    ["P-02", days("chat", 1), 0],
    ["P-03", [...days("chat", 3), ...days("ide_agent", 2)], 2],
    ["P-04", [...days("completion", 10), ...days("ide_agent", 1)], 1],
    ["P-05", days("cloud_agent", 2), 3],
    ["P-06", [...days("ide_agent", 15), ...days("cloud_agent", 2)], 3],
    ["P-07", [...days("cli", 2), ...days("code_review_active", 3)], 4],
    ["P-08", days("app", 2), 4],
    // Passive code review is delegated work, as GitHub counts it (decision 149, ADR-0046).
    ["P-09", days("code_review_passive", 20), 3],
    ["P-10", days("cloud_agent", 2, 30), 0],
  ] as const)("%s", (_id, activity, expected) => {
    expect(classifyPhase(activity, END)).toBe(expected);
  });
  it("Copilot CLI alone is Delegate (D-02)", () => {
    expect(classifyPhase(days("cli", 2), END)).toBe(3);
  });
  it("active and passive code review are one feature: their days add up, and together they never make Orchestrate", () => {
    expect(classifyPhase([...days("code_review_active", 1), ...days("code_review_passive", 1, 3)], END)).toBe(3);
    expect(classifyPhase([...days("code_review_active", 3), ...days("code_review_passive", 3)], END)).toBe(3);
    expect(classifyPhase([...days("code_review_passive", 2), ...days("cli", 2)], END)).toBe(4);
  });
  it("an impossible window end gives no crash", () => {
    expect(classifyPhase(days("chat", 3), "2026-13-01")).toBe(1);
  });
});

const row = (person: string, tool: string, surface: Surface, n: number, vendor: string | null = null): ToolActivityDay[] =>
  days(surface, n).map((d) => ({ ...d, person_key: person, tool, credits_used: null, vendor_phase: vendor }));

describe("reach, median and the GitHub mapping (ADR-0043)", () => {
  it("P-11: each tool is classified on its own; reach is the highest, with the tool named, never a mean", () => {
    const res = phasesFor([...row("kite", "github-copilot", "completion", 10), ...row("kite", "claude-code", "cloud_agent", 3)], END);
    expect(res.people.map((p) => [p.tool, p.phase])).toEqual([["claude-code", 3], ["github-copilot", 1]]);
    expect(reach(res.people)).toEqual({ phase: 3, tool: "claude-code" });
  });
  it("P-12 and AT-17: a team's single number is the median, never a value between phases", () => {
    expect(medianPhase([0, 1, 1, 3, 4])).toBe(1);
    expect(medianPhase([1, 4])).toBe(1);
    expect(medianPhase([])).toBeUndefined();
    for (const list of [[0, 4], [1, 2, 3, 4], [0, 0, 3, 3]] as Phase[][]) expect(Number.isInteger(medianPhase(list))).toBe(true);
    expect(phaseCounts([0, 1, 1, 3, 4])).toEqual({ 0: 1, 1: 2, 2: 0, 3: 1, 4: 1 });
  });
  it("P-13 and AT-14: a GitHub label that disagrees is counted, and our phase is kept", () => {
    const res = phasesFor([...row("wren", "github-copilot", "completion", 5, "Phase 2"), ...row("lark", "github-copilot", "cloud_agent", 2, "Phase 1")], END);
    expect(res.people.find((p) => p.person_key === "wren")).toMatchObject({ phase: 1, vendorPhase: "Phase 2", mismatch: true });
    expect(res.people.find((p) => p.person_key === "lark")).toMatchObject({ phase: 3, mismatch: true });
    expect(res.mismatches).toBe(2);
  });
  it("chat-only people are Assist here and No Cohort at GitHub: no mismatch (D-08)", () => {
    const res = phasesFor(row("heron", "github-copilot", "chat", 4, "No Cohort"), END);
    expect(res.people[0]).toMatchObject({ phase: 1, mismatch: false });
  });
  it("Phase 1 fits Assist and Pair", () => {
    expect(phasesFor(row("a", "github-copilot", "ide_agent", 3, "Phase 1"), END).mismatches).toBe(0);
    expect(phasesFor(row("a", "github-copilot", "completion", 3, "Phase 1"), END).mismatches).toBe(0);
  });
  it("an unknown label is counted apart and changes nothing", () => {
    const res = phasesFor(row("a", "github-copilot", "completion", 3, "Phase 9"), END);
    expect(res.mismatches).toBe(0);
    expect(res.unknownLabels).toEqual({ "Phase 9": 1 });
  });
  it("AT-18: every result that used a mapping names its version", () => {
    expect(phasesFor(row("a", "github-copilot", "chat", 3, "No Cohort"), END).people[0].mapping).toBe("GitHub phases, May 2026");
  });
  it("mappings are versioned data: none before GitHub published phases, the latest after", () => {
    expect(mappingFor("github-copilot", "2026-05-01")).toBeUndefined();
    expect(mappingFor("github-copilot", "2026-11-28")?.version).toBe("github-2026-05");
    const later = { ...PHASE_MAPPINGS[0], version: "github-2027-01", from: "2027-01-01", label: "GitHub phases, January 2027" };
    expect(mappingFor("github-copilot", "2026-12-31", [...PHASE_MAPPINGS, later])?.version).toBe("github-2026-05");
    expect(mappingFor("github-copilot", "2027-02-01", [...PHASE_MAPPINGS, later])?.version).toBe("github-2027-01");
    for (const s of PHASE_MAPPINGS) for (const r of s.rows) expect([0, 1, 2, 3, 4]).toContain(r.universal_phase);
  });
  it("people with no day in the window get no phase", () => {
    expect(phasesFor(row("a", "github-copilot", "chat", 3), "2027-06-01").people).toEqual([]);
  });
});

describe("GitHub's newest cohort names on screen (Mohamed, 9 Dec)", () => {
  it("names each raw label as GitHub's dashboard does, and keeps an unknown label as it is", () => {
    expect(githubCohortName("Phase 1", true)).toBe("Phase 1 · Code-first");
    expect(githubCohortName("phase 2", true)).toBe("Phase 2 · Agent-first");
    expect(githubCohortName("Phase 3", true)).toBe("Phase 3 · Multi-agent");
    expect(githubCohortName("Phase 9", true)).toBe("Phase 9");
  });
  it("Chat-first users only for people with some Copilot use; no use, no GitHub label", () => {
    expect(githubCohortName("No Cohort", true)).toBe("Chat-first users");
    expect(githubCohortName("No Cohort", false)).toBeNull();
    expect(githubCohortName(null, true)).toBeNull();
  });
  it("an unknown label named like an object key is counted like any other (PR #47 review)", () => {
    const day = { person_key: "a", tool: "github-copilot", date: "2026-11-28", surfaces: ["chat" as const], credits_used: null, vendor_phase: "__proto__" };
    expect(Object.entries(phasesFor([day], "2026-11-28").unknownLabels)).toEqual([["__proto__", 1]]);
  });
});

