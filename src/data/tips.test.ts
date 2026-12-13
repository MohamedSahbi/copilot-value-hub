import { describe, expect, it } from "vitest";
import type { ToolActivityDay, Surface } from "@/data/canonical";
import { DEMO_ME_FLUENCY } from "@/data/demo";
import { TIPS, answerReason, needsReview, pickTips, shownCount, usageOf, type TipData } from "@/data/tips";

const base: TipData = { check: {}, more: {}, days: [], fluency: DEMO_ME_FLUENCY[0] };
const day = (date: string, surfaces: Surface[]): ToolActivityDay => ({ person_key: "me", tool: "github-copilot", date, surfaces, credits_used: null, vendor_phase: null });
const ids = (d: TipData, marked: string[] = []) => pickTips(d, new Set(marked)).map((p) => p.tip.id);

describe("tips catalogue", () => {
  it("has unique ids and reviewed dates", () => {
    expect(new Set(TIPS.map((t) => t.id)).size).toBe(TIPS.length);
    for (const t of TIPS) expect(needsReview(t, Date.parse("2026-12-12"))).toBe(false);
  });
  it("reads only the 14 answers, More questions and files: no tip without data", () => {
    // The demo's Fluency file fires "first-skill" (Customisation stage 1); nothing else without answers or usage.
    expect(ids(base)).toEqual(["first-skill"]);
    expect(ids({ ...base, fluency: undefined })).toEqual(["fluency-extension"]);
  });
});

describe("usageOf", () => {
  it("counts days per surface in the latest 28 days", () => {
    const u = usageOf([day("2026-11-28", ["ide_agent"]), day("2026-11-27", ["completion"]), day("2026-10-01", ["cloud_agent"])])!;
    expect(u.days).toBe(2);
    expect(u.on("ide_agent")).toBe(1);
    expect(u.on("cloud_agent")).toBe(0);
    expect(usageOf([])).toBeUndefined();
  });
});

describe("pickTips", () => {
  it("prefers the usage export over the answer for the same tip", () => {
    const answers = { ...base, check: { af1: 0, af5: 0 } };
    expect(ids(answers)).toEqual(expect.arrayContaining(["agent-first-task", "review-first-pass"]));
    // Usage shows agent mode and code review: the answers no longer fire those tips.
    const used = { ...answers, days: [day("2026-11-28", ["ide_agent", "code_review_active"])] };
    expect(ids(used)).not.toContain("agent-first-task");
    expect(ids(used)).not.toContain("review-first-pass");
    // Agent mode without the cloud agent: delegate, named from the file.
    const p = pickTips(used, new Set()).find((x) => x.tip.id === "delegate-issue")!;
    expect(p.reason).toEqual({ source: "usage", text: "Agent mode on 1 day, the cloud agent on none, last 28 days, to 28 Nov 2026." });
  });
  it("names the usage export's last day, so an old export doesn't read as today (PR #79 review)", () => {
    const old = { ...base, check: { af1: 0, af5: 0 }, days: [day("2025-03-02", ["completion"])] };
    expect(pickTips(old, new Set()).find((x) => x.reason?.source === "usage")?.reason?.text).toMatch(/, to 2 Mar 2025\.$/);
    const sept = { ...old, days: [day("2026-09-05", ["completion"])] };
    expect(pickTips(sept, new Set()).find((x) => x.reason?.source === "usage")?.reason?.text).toMatch(/, to 5 Sep 2026\.$/);
  });
  it("reads More questions for learning time and AI output time", () => {
    const p = pickTips({ ...base, more: { exp4: "lt1", exp3: "4-8" } }, new Set());
    expect(p.find((x) => x.tip.id === "practice-slot")?.reason).toEqual({ source: "more", text: "Time to learn and practise: under 1 hour a week." });
    expect(p.find((x) => x.tip.id === "review-together")?.reason.source).toBe("more");
  });
  it("asks for the AI Fluency file only when none is loaded", () => {
    expect(ids({ ...base, fluency: undefined })).toContain("fluency-extension");
    expect(ids(base)).not.toContain("fluency-extension");
  });
  it("puts tips that suit the result first, then those that fit the learning time", () => {
    const d: TipData = { ...base, fluency: undefined, check: { af2: 0, eb4: 0, af6: 0 }, quadrant: "foundations", more: { exp4: "lt1" } };
    // small-prs suits "foundations"; refresh-instructions (60 min) is longer than under an hour, so it goes last.
    expect(ids(d)).toEqual(["small-prs", "model-per-task", "practice-slot", "fluency-extension", "refresh-instructions"]);
  });
  it("an answer one step higher picks a tip that suits the result", () => {
    // No AI Fluency file: only "fluency-extension" asks for it, whatever the result.
    const d: TipData = { ...base, fluency: undefined, check: { eb4: 2 } };
    expect(ids(d)).toEqual(["fluency-extension"]);
    expect(ids({ ...d, quadrant: "foundations" })).toEqual(["small-prs", "fluency-extension"]);
    expect(ids({ ...d, quadrant: "lead" })).toEqual(["fluency-extension"]);
  });
  it("leaves out ticked tips", () => {
    expect(ids(base, ["first-skill"])).toEqual([]);
  });
  it("gives lead tips only to that result", () => {
    const d: TipData = { ...base, check: { af2: 4, af4: 0 } };
    expect(ids(d)).not.toContain("share-skill");
    expect(ids({ ...d, quadrant: "lead" })).toEqual(expect.arrayContaining(["share-skill", "parallel-agents"]));
  });
});

describe("answerReason and shownCount", () => {
  it("names the question in a few words and the answer", () => {
    expect(answerReason({ ...base, check: { af5: 1 } }, "af5")).toEqual({ source: "answer", text: "\"I use AI code review and…\": Monthly." });
  });
  it("shows one tip in a month that wasn't typical", () => {
    expect(shownCount({ c2: "away" })).toBe(1);
    expect(shownCount({ c2: "typical" })).toBe(3);
    expect(shownCount({})).toBe(3);
  });
});

describe("test-data/me-tips", () => {
  it("picks the tips its README says, from the profile and the usage file", async () => {
    const { readFileSync } = await import("node:fs");
    const { parseHubJson } = await import("@/data/files");
    const { githubCopilotAdapter } = await import("@/data/adapters/github-copilot");
    const { resultOf } = await import("@/data/self-check");
    const dir = new URL("../../test-data/me-tips/", import.meta.url);
    const p = parseHubJson(JSON.parse(readFileSync(new URL("profile-dev-wren-tips.json", dir), "utf8")), "t").profiles[0];
    const lines = readFileSync(new URL("usage-wren-november.ndjson", dir), "utf8").trim().split("\n").map((l) => JSON.parse(l) as Record<string, unknown>);
    const days = githubCopilotAdapter.read(lines).activity;
    const check = p.checks!.at(-1)!;
    const r = resultOf(check);
    const d: TipData = { check: check.answers, more: p.answers, days, quadrant: r.quadrant?.id, fluencyScore: r.fluency };
    expect(r.quadrant?.name).toBe("Grow step by step");
    const picked = pickTips(d, new Set(Object.keys(p.tipMarks ?? {}))).map((x) => x.tip.id);
    expect(picked.slice(0, 3)).toEqual(["context-first", "small-prs", "tests-that-catch"]);
    expect(picked[3]).toBe("practice-slot");
    expect(picked.slice(4).sort()).toEqual(["cli-terminal", "delegate-issue", "fluency-extension", "model-per-task", "review-first-pass", "review-together"]);
    // Without the usage file, code review comes from the answer instead.
    const answersOnly = pickTips({ ...d, days: [] }, new Set(["refresh-instructions"]));
    expect(answersOnly.find((x) => x.tip.id === "review-first-pass")?.reason.source).toBe("answer");
    expect(answersOnly.map((x) => x.tip.id)).not.toContain("delegate-issue");
  });
});
