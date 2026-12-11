import { describe, expect, it } from "vitest";
import type { Answers, Response } from "@/data/assessment";
import { MIN_ANSWERS, teamAnswers } from "@/data/team-answers";

const person = (i: number, answers: Answers, extra: Partial<Response> = {}): Response => ({
  id: `p${i}`, handle: `dev-${i}`, name: `Person ${i}`, role: "Developer", department: "Dept", team: "Alpha", seniority: "Senior",
  environment: "VS Code", submittedAt: "2026-11-20T09:00:00.000Z", answers, ...extra,
});
const full = (i: number, over: Answers = {}) => person(i, { d1: "2-4", exp2: "4", exp3: "1-2", exp4: "lt1", c2: "typical", ...over });
const team = (n: number, over: (i: number) => Answers = () => ({})) => Array.from({ length: n }, (_, i) => full(i, over(i)));
const ALPHA = { teams: ["Alpha"] };

describe("teamAnswers: the team's More questions on /team (B5b, EXP-01 to EXP-04)", () => {
  it("shows no number and no words under 5 people, even when the Circle shows smaller teams", () => {
    const t = teamAnswers(team(MIN_ANSWERS - 1, (i) => ({ win: `Win ${i}` })), ALPHA);
    expect(t).toMatchObject({ members: 4, answered: 4, needed: 5, saved: null, safe: null, fixing: null, learning: null, situation: null });
  });

  it("counts each KPI as the definitions say once 5 people answered", () => {
    const t = teamAnswers(team(5, (i) => ({
      d1: ["0", "lt1", "1-2", "2-4", "8+"][i], exp2: ["5", "4", "3", "2", "4"][i], exp3: ["4-8", "8+", "2-4", "0", "lt1"][i], exp4: ["0", "0", "lt1", "1-2", "4+"][i],
    })), ALPHA);
    expect(t.saved).toEqual({ band: "1–2 hours", count: { n: 3, of: 5 } });
    expect(t.safe).toEqual({ n: 3, of: 5 });
    expect(t.fixing).toEqual({ n: 2, of: 5 });
    expect(t.learning).toEqual({ band: "under 1 hour", count: { n: 2, of: 5 } });
  });

  it("gates each question on its own: 5 people, but only 4 answered one question", () => {
    const t = teamAnswers(team(5, (i): Answers => (i === 0 ? { exp2: "" } : {})), ALPHA);
    expect(t.safe).toBeNull();
    expect(t.saved).not.toBeNull();
  });

  it("counts each person once, with their latest profile, and only the row's teams", () => {
    const records = [...team(5), full(0, { exp2: "1" }), person(9, { d1: "8+" }, { team: "Beta" })];
    records[5] = { ...records[5], id: "p0-new", submittedAt: "2026-11-25T09:00:00.000Z" };
    const t = teamAnswers(records, ALPHA);
    expect(t.members).toBe(5);
    expect(t.safe).toEqual({ n: 4, of: 5 });
  });

  it("leaves out answers older than a quarter before the team's newest", () => {
    const records = team(6);
    records[0] = { ...records[0], submittedAt: "2026-06-01T09:00:00.000Z" };
    const t = teamAnswers(records, ALPHA);
    expect(t.answered).toBe(5);
    expect(t.window).toEqual({ from: "2026-11-20", to: "2026-11-20" });
  });

  it("gives the situation as counts, and words without who wrote them, in an order that doesn't follow the profiles", () => {
    const t = teamAnswers(team(6, (i) => ({
      c2: i < 2 ? "admin" : "typical", needs: i < 3 ? ["time", "agent"] : ["time"],
      ...(i % 2 ? { win: `Win from ${5 - i}` } : { pain: `Pain from ${5 - i}` }),
    })), ALPHA);
    expect(t.situation?.light).toEqual({ n: 2, of: 6 });
    expect(t.situation?.needs).toEqual([{ label: "Protected time to practise", n: 6 }, { label: "Agent mode / CLI / coding agent workshop", n: 3 }]);
    expect(t.situation?.words).toHaveLength(6);
    expect(t.situation?.words[0]).toEqual({ kind: "win", text: "Win from 0" });
    // Nothing but the kind and the text: no name, role, handle or team travels with a quote.
    for (const w of t.situation!.words) expect(Object.keys(w).sort()).toEqual(["kind", "text"]);
  });

  it("gates the light month and what would help on their own: 5 answered the numbers, only 4 gave those", () => {
    const t = teamAnswers(team(5, (i): Answers => (i === 0 ? { c2: "" } : { needs: i === 1 ? [] : ["time"] })), ALPHA);
    expect(t.safe).not.toBeNull();
    expect(t.situation?.light).toBeNull();
    expect(t.situation?.needs).toEqual([]);
  });

  it("says no one answered rather than zero", () => {
    const t = teamAnswers([person(1, { c2: "typical" })], ALPHA);
    expect(t).toMatchObject({ answered: 0, window: null, saved: null });
  });
});
