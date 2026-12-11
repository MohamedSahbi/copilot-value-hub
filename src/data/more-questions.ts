// "More questions" on `/me` (B5a, question bank 3): the only self-reported answers the 28 KPIs need beyond the 14
// questions of "Where am I with AI?" (EXP-01 to EXP-04), and four about the person's situation, so numbers sit next
// to people's words and context (PRODUCT.md; Mohamed's pick B, 11 Dec, decision 218). Everything else comes from data:
// the usage export, the AI Fluency file, the delivery file. Kept in the person's own profile file; team views read the
// answers only as counts from 5 people, and the words without a name (metric-definitions.md).
import { QUESTIONS, cleanAnswers, shownFor, type Answers, type Question } from "@/data/assessment";

const HOUR_BANDS = [
  { value: "0", label: "None" },
  { value: "lt1", label: "Under 1 hour" },
  { value: "1-2", label: "1–2 hours" },
  { value: "2-4", label: "2–4 hours" },
  { value: "4-8", label: "4–8 hours" },
  { value: "8+", label: "More than 8 hours" },
];

const byId = (id: string) => QUESTIONS.find((q) => q.id === id)!;

/** The KPI each question feeds, so the card and Reference can say why it is asked. */
export const MORE_KPI: Record<string, string> = { d1: "EXP-01", exp2: "EXP-02", exp3: "EXP-03", exp4: "EXP-04" };

/**
 * Time saved keeps its id and bands (`d1`, `d1x`), so `/value`'s return reads it as before (decision 59). The other
 * three are new in question bank 3. `exp2` is a 1 to 5 agree scale, as EXP-02 counts 4 or 5.
 */
export const MORE_QUESTIONS: readonly Question[] = [
  { ...byId("d1"), section: "More questions" },
  { ...byId("d1x"), section: "More questions" },
  { id: "exp2", section: "More questions", kind: "scale", prompt: "I feel safe to experiment and fail with AI in my team." },
  { id: "exp3", section: "More questions", kind: "single", prompt: "In a typical week, how many hours do you spend reviewing, correcting or managing AI output?", options: HOUR_BANDS },
  {
    id: "exp4", section: "More questions", kind: "single", prompt: "In a typical week, how many hours do you have set aside to learn and practise AI tools?",
    options: [...HOUR_BANDS.slice(0, 4), { value: "4+", label: "More than 4 hours" }],
  },
  // Your situation: context for the numbers, not a score. Same ids as before, so older profiles read the same.
  { ...byId("c2"), section: "Your situation" },
  { ...byId("needs"), section: "Your situation" },
  { ...byId("win"), section: "Your situation" },
  { ...byId("pain"), section: "Your situation" },
];

const IDS = new Set(MORE_QUESTIONS.map((q) => q.id));
/** Questions every person answers: the four for the KPIs and "Was last month typical?". The rest are optional. */
export const MORE_REQUIRED = MORE_QUESTIONS.filter((q) => !q.optional);

/** The answers to these questions alone, as saved: a conditional answer whose condition no longer holds is dropped. */
export function moreAnswers(answers: Answers): Answers {
  const mine = Object.fromEntries(Object.entries(answers).filter(([k, v]) => IDS.has(k) && v !== "" && v !== undefined && !(Array.isArray(v) && !v.length)));
  const shown = Object.fromEntries(Object.entries(mine).filter(([k]) => shownFor(MORE_QUESTIONS.find((q) => q.id === k)!, mine)));
  return cleanAnswers(shown);
}

/** How many of the required questions have an answer. */
export function moreAnsweredCount(answers: Answers): number {
  return MORE_REQUIRED.filter((q) => typeof answers[q.id] === "string" && answers[q.id] !== "").length;
}

/** A profile's answers with new answers to these questions: earlier answers to them are replaced, others are kept. */
export function withMoreAnswers(previous: Answers, next: Answers): Answers {
  const kept = Object.fromEntries(Object.entries(previous).filter(([k]) => !IDS.has(k)));
  return { ...kept, ...moreAnswers(next) };
}
