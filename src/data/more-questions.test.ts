import { describe, expect, it } from "vitest";
import { MORE_KPI, MORE_QUESTIONS, MORE_REQUIRED, moreAnswers, moreAnsweredCount, withMoreAnswers } from "@/data/more-questions";
import { hoursSaved } from "@/data/value";

describe("More questions on /me (question bank 3, EXP-01 to EXP-04)", () => {
  it("asks what the KPIs need, then four about your situation (decision 218, option B)", () => {
    expect(MORE_QUESTIONS.map((q) => q.id)).toEqual(["d1", "d1x", "exp2", "exp3", "exp4", "c2", "needs", "win", "pain"]);
    expect(MORE_REQUIRED.map((q) => MORE_KPI[q.id] ?? q.id)).toEqual(["EXP-01", "EXP-02", "EXP-03", "EXP-04", "c2"]);
    expect(MORE_QUESTIONS.filter((q) => q.section === "Your situation").filter((q) => q.optional).map((q) => q.id)).toEqual(["needs", "win", "pain"]);
  });
  it("keeps your words as text and what would help as a list", () => {
    expect(moreAnswers({ win: "Tests in an hour", needs: ["time", "reviews"], c2: "admin" })).toEqual({ c2: "admin", needs: ["time", "reviews"], win: "Tests in an hour" });
  });
  it("keeps time saved readable by /value's return", () => {
    expect(hoursSaved({ answers: withMoreAnswers({}, { d1: "8+", d1x: "20" }) })).toEqual([15, 20, 25]);
    expect(hoursSaved({ answers: withMoreAnswers({}, { d1: "2-4" }) })).toEqual([2, 3, 4]);
  });
  it("drops other answers, empty ones, and the number when time saved is not 'More than 8 hours'", () => {
    expect(moreAnswers({ d1: "4-8", d1x: "20", exp2: "4", exp3: "", f1: "explorer" })).toEqual({ d1: "4-8", exp2: "4" });
  });
  it("replaces earlier answers to these questions and keeps the rest of the profile", () => {
    const before = { d1: "0", exp3: "8+", c1: "most" };
    expect(withMoreAnswers(before, { d1: "1-2", exp2: "5" })).toEqual({ c1: "most", d1: "1-2", exp2: "5" });
  });
  it("counts the five required answers", () => {
    expect(moreAnsweredCount({})).toBe(0);
    expect(moreAnsweredCount({ d1: "8+", exp2: "3", exp3: "0", exp4: "4+", c2: "typical" })).toBe(5);
  });
});
