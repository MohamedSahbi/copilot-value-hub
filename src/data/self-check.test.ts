import { describe, expect, it } from "vitest";
import {
  CHECK_ITEMS, QUADRANTS, QUICK_ITEMS, SHARPEN_ITEMS, axisScore, changeSince, mergeChecks, quadrantOf, resultOf, sharedResultOf, stageOf, tipParts, withAnswers,
} from "@/data/self-check";
import { checksFromRows, selfCheckRows, surveyRows } from "@/data/adapters/profiles";
import { forTeamPack } from "@/data/files";
import { parseResponse } from "@/data/schemas";
import { SAMPLE_RESPONSES } from "@/data/assessment";
import { DEMO_PROFILE_ID } from "@/data/demo";

const answers = (f: number[], b: number[]) => ({
  ...Object.fromEntries(f.map((v, i) => [`af${i + 1}`, v])),
  ...Object.fromEntries(b.map((v, i) => [`eb${i + 1}`, v])),
});

describe("self-check items (spec section 7)", () => {
  it("has 8 fluency and 6 fundamentals questions, and the quick pass asks F1, F2, F6, B1, B4 and B5", () => {
    expect(CHECK_ITEMS.filter((i) => i.axis === "fluency")).toHaveLength(8);
    expect(CHECK_ITEMS.filter((i) => i.axis === "fundamentals")).toHaveLength(6);
    expect(QUICK_ITEMS.map((i) => i.spec)).toEqual(["F1", "F2", "F6", "B1", "B4", "B5"]);
    expect(SHARPEN_ITEMS).toHaveLength(8);
  });
});

describe("scores", () => {
  it("AT-09: fluency 50 (Collaborator, high), fundamentals 71 (strong), Lead and orchestrate", () => {
    const r = resultOf({ date: "2026-12-01", answers: answers([4, 2, 0, 0, 3, 2, 1, 4], [3, 3, 2, 4, 3, 2]) });
    expect(r.fluency).toBe(50);
    expect(r.stage).toBe("Collaborator");
    expect(r.fundamentals).toBe(71);
    expect(r.quadrant?.name).toBe("Lead and orchestrate");
    expect(r.provisional).toBe(false);
    expect(r.answered).toBe(14);
  });

  it("AT-10: the short version with B1 = 4, B2 = 3, B4 = 2 gives fundamentals 75", () => {
    expect(axisScore({ eb1: 4, eb2: 3, eb4: 2 }, "fundamentals")).toBe(75);
  });

  it("scores only answered questions, and gives null for an axis with none", () => {
    expect(axisScore({ af1: 4 }, "fluency")).toBe(100);
    expect(axisScore({ af1: 4 }, "fundamentals")).toBeNull();
    const r = resultOf({ date: "2026-12-01", answers: { af1: 4 } });
    expect(r.quadrant).toBeNull();
    expect(r.provisional).toBe(true);
  });

  it("ignores answers outside 0 to 4 and unknown questions", () => {
    expect(axisScore({ af1: 5, af2: -1, af3: 1.5, zz: 4 } as Record<string, number>, "fluency")).toBeNull();
  });

  it("places the thresholds at 50 for fluency and 60 for fundamentals", () => {
    expect(quadrantOf(50, 60).id).toBe("lead");
    expect(quadrantOf(49, 60).id).toBe("agentic");
    expect(quadrantOf(50, 59).id).toBe("foundations");
    expect(quadrantOf(49, 59).id).toBe("steps");
    expect([0, 24, 25, 49, 50, 74, 75, 100].map(stageOf)).toEqual(["Skeptic", "Skeptic", "Explorer", "Explorer", "Collaborator", "Collaborator", "Strategist", "Strategist"]);
  });

  it("gives a first result from the six quick questions", () => {
    const r = resultOf({ date: "2026-12-01", answers: { af1: 3, af2: 2, af6: 3, eb1: 4, eb4: 3, eb5: 3 } });
    expect(r).toMatchObject({ fluency: 67, fundamentals: 83, answered: 6, provisional: true });
    expect(r.quadrant?.id).toBe("lead");
  });
});

describe("results over time", () => {
  const oct = { date: "2026-10-31", answers: { af1: 1, af2: 0, af6: 1, eb1: 2, eb4: 2, eb5: 2 } };
  const nov = { date: "2026-11-28", answers: { af1: 2, af2: 2, af6: 2, eb1: 3, eb4: 3, eb5: 2 } };

  it("keeps one result per day, oldest first, the later list winning", () => {
    const merged = mergeChecks([nov], [oct], [{ date: "2026-11-28", answers: { af1: 4 } }]);
    expect(merged.map((c) => c.date)).toEqual(["2026-10-31", "2026-11-28"]);
    expect(merged[1].answers).toEqual({ af1: 4 });
  });

  it("adds answers to a day's result when sharpening", () => {
    const out = withAnswers([oct, nov], "2026-11-28", { af3: 4 });
    expect(out[1].answers).toEqual({ ...nov.answers, af3: 4 });
    expect(out[0]).toEqual(oct);
  });

  it("works out the change against the result before the latest", () => {
    expect(changeSince([nov])).toBeUndefined();
    const c = changeSince([oct, nov])!;
    expect(c.before.date).toBe("2026-10-31");
    expect(c.fluency).toBe(50 - 17);
    expect(c.fundamentals).toBe(67 - 50);
    expect(c.before.quadrant?.id).toBe("steps");
    expect(c.latest.quadrant?.id).toBe("lead");
  });
});

describe("survey rows (ADR-0042) and privacy (spec section 7)", () => {
  const checks = [{ date: "2026-11-28", answers: { af1: 2, eb1: 3 } }];

  it("turns results into self_assessment rows and back", () => {
    const rows = selfCheckRows(checks, { respondent_key: "dev-a", team_key: null });
    expect(rows).toEqual([
      { respondent_key: "dev-a", team_key: null, date: "2026-11-28", instrument: "self_assessment", item_id: "af1", value: 2 },
      { respondent_key: "dev-a", team_key: null, date: "2026-11-28", instrument: "self_assessment", item_id: "eb1", value: 3 },
    ]);
    expect(checksFromRows(rows)).toEqual(checks);
  });

  it("leaves out a result with a bad day and answers to unknown questions", () => {
    expect(selfCheckRows([{ date: "2026-13-01", answers: { af1: 2 } }, { date: "2026-11-01", answers: { __proto__: 1, zz: 2 } as Record<string, number> }])).toEqual([]);
  });

  it("never puts results in the rows team views read, nor in a team pack", () => {
    const sample = SAMPLE_RESPONSES.find((r) => r.id === DEMO_PROFILE_ID)!;
    expect(sample.checks?.length).toBe(2);
    expect(surveyRows([sample]).surveys.some((r) => /^(af|eb)\d$/.test(r.item_id))).toBe(false);
    expect(forTeamPack(sample)).not.toHaveProperty("checks");
  });

  it("reads results from a profile file, dropping what it can't trust", () => {
    const base = { id: "p1", submittedAt: "2026-11-28T09:00:00Z", name: "Dev A", role: "Developer", team: "Heron", answers: {} };
    const parsed = parseResponse({ ...base, checks: [
      { date: "2026-11-28", answers: { af1: 2, eb1: 9, zz: 1 } },
      { date: "2026-10-01", answers: { af2: 1 } },
      { date: "nope", answers: { af1: 1 } },
      { date: "2026-09-01", answers: {} },
      "junk",
    ] });
    expect(parsed.ok && parsed.value.checks).toEqual([
      { date: "2026-10-01", answers: { af2: 1 } },
      { date: "2026-11-28", answers: { af1: 2 } },
    ]);
    const none = parseResponse({ ...base, checks: "x" });
    expect(none.ok && none.value.checks).toBeUndefined();
  });
});

describe("PR #52 review round 1", () => {
  it("keeps the newest 50 results, and bad entries don't push good ones out", async () => {
    const base = { id: "p1", submittedAt: "2026-11-28T09:00:00Z", name: "", role: "Developer", team: "Heron", answers: {} };
    const day = (i: number) => new Date(Date.UTC(2020, 0, 1) + i * 86_400_000).toISOString().slice(0, 10);
    const checks = [...Array.from({ length: 10 }, () => "junk"), ...Array.from({ length: 60 }, (_, i) => ({ date: day(i), answers: { af1: 1 } }))];
    const parsed = parseResponse({ ...base, checks });
    const kept = parsed.ok ? parsed.value.checks! : [];
    expect(kept).toHaveLength(50);
    expect(kept.at(-1)!.date).toBe(day(59));
    expect(kept[0].date).toBe(day(10));
  });

  it("never counts the demo's sample profile as your own", async () => {
    const { ownChecks, ownProfiles } = await import("@/features/hub-context");
    const sample = SAMPLE_RESPONSES.find((r) => r.id === DEMO_PROFILE_ID)!;
    const mine = { ...sample, id: "r-mine", checks: [{ date: "2026-12-01", answers: { af1: 3 } }] };
    const ids = new Set([DEMO_PROFILE_ID, "r-mine"]);
    expect(ownProfiles([sample, mine], ids).map((r) => r.id)).toEqual(["r-mine"]);
    expect(ownChecks([sample, mine], ids, []).map((c) => c.date)).toEqual(["2026-12-01"]);
  });
});

describe("tipParts", () => {
  it("gives every tip a title, and the rest as its body", () => {
    for (const q of Object.values(QUADRANTS)) for (const t of q.tips) {
      const { title, body } = tipParts(t);
      expect(title.length).toBeGreaterThan(10);
      expect(`${title} ${body}`.trim()).toBe(t.trim());
    }
    expect(tipParts("Review one PR together. Slow down first.")).toEqual({ title: "Review one PR together.", body: "Slow down first." });
  });
});

describe("the result shared with the lead (B3c, spec section 7)", () => {
  const base = { id: "p1", submittedAt: "2026-11-28T09:00:00Z", name: "Dev A", role: "Developer", team: "Heron", answers: {} };
  const all = (n: number) => Object.fromEntries(CHECK_ITEMS.map((i) => [i.id, n]));

  it("takes the latest result's name and stage, never the answers", () => {
    const shared = sharedResultOf([{ date: "2026-11-01", answers: all(0) }, { date: "2026-12-01", answers: all(4) }]);
    expect(shared).toEqual({ date: "2026-12-01", quadrant: "lead", stage: "Strategist" });
    expect(sharedResultOf([])).toBeUndefined();
    expect(sharedResultOf([{ date: "2026-12-01", answers: {} }])).toBeUndefined();
  });

  it("is read from a profile file only when it names a known result and stage", () => {
    const read = (x: unknown) => { const r = parseResponse(x); return r.ok ? r.value.sharedResult : "not read"; };
    expect(read({ ...base, sharedResult: { date: "2026-12-01", quadrant: "agentic", stage: "Explorer" } })).toEqual({ date: "2026-12-01", quadrant: "agentic", stage: "Explorer" });
    expect(read({ ...base, sharedResult: { date: "2026-12-01", quadrant: "boss", stage: "Explorer" } })).toBeUndefined();
    expect(read({ ...base, sharedResult: { date: "2026-12-01", quadrant: "steps", stage: "<b>" } })).toEqual({ date: "2026-12-01", quadrant: "steps", stage: null });
  });

  it("stays in the team pack the lead keeps, while the answers stay out", () => {
    const r = { ...SAMPLE_RESPONSES[0], checks: [{ date: "2026-12-01", answers: all(2) }], sharedResult: { date: "2026-12-01", quadrant: "agentic" as const, stage: "Collaborator" } };
    const packed = forTeamPack(r);
    expect(packed.sharedResult).toEqual(r.sharedResult);
    expect(packed).not.toHaveProperty("checks");
  });
});

describe("question bank 3 (Q2, F4)", () => {
  it("words quick question eb5 positively, with no double negative on the 'Rarely true … Always true' scale", () => {
    const eb5 = CHECK_ITEMS.find((i) => i.id === "eb5")!;
    expect(eb5.quick).toBe(true);
    expect(eb5.text).toBe("My AI-assisted PRs pass review without major rework.");
    expect(eb5.text).not.toMatch(/rarely|never|not /i);
  });
});
