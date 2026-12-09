import { describe, expect, it } from "vitest";
import { SAMPLE_RESPONSES } from "@/data/assessment";
import { isCliFluency, parseCliFluency } from "@/data/fluency-cli";
import { describeSkipped, majorOf, parseFluencySummary, parseResponse, UserMetricSchema } from "@/data/schemas";

describe("describeSkipped", () => {
  it("lists reasons, most first, and says nothing when nothing was skipped", () => {
    expect(describeSkipped({ "without a login": 1, "not JSON": 2 }, "line")).toBe("3 lines skipped: 2 not JSON, 1 without a login");
    expect(describeSkipped({ "no team": 1 }, "row")).toBe("1 row skipped: 1 no team");
    expect(describeSkipped({}, "line")).toBe("");
  });
});

describe("majorOf", () => {
  it("reads the major version", () => {
    expect(majorOf("cvh.profile/1")).toBe(1);
    expect(majorOf("cvh.profile/2.4")).toBe(2);
    expect(majorOf("cvh.profile/x")).toBeNaN();
  });
});

describe("profile schema", () => {
  it("keeps a work email cleaned, and drops one that isn't an email (ADR-0045)", () => {
    const email = (e: unknown) => { const r = parseResponse({ ...SAMPLE_RESPONSES[0], email: e }); return r.ok ? r.value.email : "failed"; };
    expect(email(" Ana@Example.com ")).toBe("ana@example.com");
    expect(email("<b>ana</b>")).toBeUndefined();
    expect(email(42)).toBeUndefined();
  });
  const person = SAMPLE_RESPONSES[0];
  it("keeps a valid profile as it is", () => {
    expect(parseResponse(person)).toEqual({ ok: true, value: person });
  });
  it("drops unknown fields and answers that are not text", () => {
    const r = parseResponse({ ...person, extra: "x", answers: { u1: "daily", bad: 5, list: ["a", 2], ok: ["a", "b"] } });
    expect(r.ok && r.value).toMatchObject({ answers: { u1: "daily", ok: ["a", "b"] } });
    expect(r.ok && r.value).not.toHaveProperty("extra");
  });
  it("caps long text", () => {
    const r = parseResponse({ ...person, name: "n".repeat(500), answers: { win: "w".repeat(5000) } });
    expect(r.ok && r.value.name).toHaveLength(120);
    expect(r.ok && r.value.answers.win).toHaveLength(2000);
  });
  it("defaults an empty department and drops an empty handle", () => {
    const r = parseResponse({ ...person, department: " ", handle: "" });
    expect(r.ok && r.value.department).toBe("Unassigned");
    expect(r.ok && r.value).not.toHaveProperty("handle", "");
  });
  it("says why a profile was left out", () => {
    expect(parseResponse({ ...person, role: "Wizard" })).toEqual({ ok: false, reason: "unknown role" });
    expect(parseResponse({ ...person, team: "" })).toEqual({ ok: false, reason: "no team" });
    expect(parseResponse({ ...person, id: 5 })).toEqual({ ok: false, reason: "missing fields" });
    expect(parseResponse("x")).toEqual({ ok: false, reason: "not a profile" });
  });
  it("drops a damaged Fluency summary but keeps the profile", () => {
    const r = parseResponse({ ...person, fluency: { fileName: 5 } });
    expect(r.ok && r.value.fluency).toBeUndefined();
  });
});

describe("Fluency summary schema", () => {
  const base = { fileName: "f.json", importedAt: "2026-12-01T00:00:00Z", format: "cli-fluency" };
  it("drops tip links that are not https, so a crafted file can't add a javascript: link", () => {
    const f = parseFluencySummary({ ...base, categories: [{ qid: "f1", name: "Prompting", stage: 2, evidence: [], tips: [{ text: "t", links: [{ label: "bad", url: "javascript:alert(1)" }] }] }] });
    expect(f?.categories?.[0].tips[0].links).toEqual([]);
    const ok = parseFluencySummary({ ...base, categories: [{ qid: "f1", name: "Prompting", stage: 2, evidence: [], tips: [{ text: "t", links: [{ label: "docs", url: "https://docs.github.com/x" }] }] }] });
    expect(ok?.categories?.[0].tips[0].links).toHaveLength(1);
  });
  it("refuses stages outside 1 to 4 and summaries with no data", () => {
    expect(parseFluencySummary({ ...base, categories: [{ qid: "f1", name: "P", stage: 9, evidence: [], tips: [] }] })?.categories).toBeUndefined();
    expect(parseFluencySummary({ ...base })).toBeUndefined();
  });
  it("drops signals of the wrong type and keeps the rest", () => {
    const f = parseFluencySummary({ ...base, categories: [], signals: { sessions: 12, toolFailPct: "lots", models: ["gpt", "claude"] } });
    expect(f?.signals).toMatchObject({ sessions: 12, models: ["gpt", "claude"] });
    expect(f?.signals?.toolFailPct).toBeUndefined();
  });
});

describe("Fluency CLI export schema", () => {
  const sample = {
    overallStage: 3, overallLabel: "Stage 3: Collaborator", lastUpdated: "2026-11-30T10:00:00Z",
    categories: [
      { category: "Prompt Engineering", stage: 3, evidence: ["Uses multi-turn chats"], tips: ["Try [plan mode](https://docs.github.com/copilot)"] },
      { category: "Context Engineering", stage: "high" },
      "junk",
    ],
    period: { sessions: 40 },
  };
  it("recognises the export and skips categories that don't fit", () => {
    expect(isCliFluency(sample)).toBe(true);
    const f = parseCliFluency(sample, "fluency.json");
    expect(f.categories?.map((c) => c.qid)).toEqual(["f1"]);
    expect(f.overallStage).toBe(3);
  });
  it("does not mistake other JSON for the export", () => {
    expect(isCliFluency({ categories: [{ name: "x" }] })).toBe(false);
    expect(isCliFluency([])).toBe(false);
  });
});

describe("usage summary schema", () => {
  it("needs a login and day counts, and fills the rest", () => {
    const filled = UserMetricSchema.safeParse({ login: "a", days: 2, activeDays: 1 }).data;
    expect(filled).toMatchObject({ usedAgent: false, lastDay: "" });
    // A missing count is left out, never read as 0 (PR #21 review).
    expect(filled).not.toHaveProperty("interactions");
    expect(filled).not.toHaveProperty("generations");
    expect(filled).not.toHaveProperty("acceptances");
    expect(UserMetricSchema.safeParse({ login: "", days: 2, activeDays: 1 }).success).toBe(false);
    expect(UserMetricSchema.safeParse({ login: "a", days: -1, activeDays: 1 }).success).toBe(false);
  });
});

describe("tip ticks with a long id (PR #19 review)", () => {
  it("drops only the long id, not every tick", () => {
    const base = { id: "x", submittedAt: "2026-11-01T10:00:00Z", name: "A", role: "Developer", department: "D", team: "T", seniority: "Senior", environment: "VS Code", answers: {} };
    const res = parseResponse({ ...base, tipMarks: { ok: "done", ["x".repeat(80)]: "skip" } });
    expect(res.ok && res.value.tipMarks).toEqual({ ok: "done" });
  });
});
