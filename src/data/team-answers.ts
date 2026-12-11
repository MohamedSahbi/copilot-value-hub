// What a team says in "More questions" on `/me` (B5b, ADR-0057): EXP-01 to EXP-04 and "Your situation", for one row of
// `/team`. Privacy rules live here, so every view that reads them gets the same ones (spec section 8, rule 1):
// - a number shows only once MIN_ANSWERS people answered that question (the KPIs' minimum), even when the Circle shows
//   smaller teams; below it the view gets no number at all, never a partial one;
// - people's words show only once MIN_ANSWERS people answered, without a name, role or handle, in a fixed order that
//   doesn't follow the order of the profiles.
import { QUESTIONS, type Answers, type Response } from "@/data/assessment";
import type { TeamUnit } from "@/data/floors";
import { latestPerPerson } from "@/data/value-chain";

/** The fewest people whose answer a number counts (metric-definitions.md: "Quarter · 5 respondents"). Not a Circle setting. */
export const MIN_ANSWERS = 5;
/** EXP-01 to EXP-04 cover a quarter: answers older than this many days before the team's newest answer are left out. */
export const ANSWER_DAYS = 90;
/** At most this many quotes show, so the card stays the size of the others. */
export const MAX_WORDS = 4;

const bands = (id: string) => QUESTIONS.find((q) => q.id === id)?.options?.map((o) => ({ value: o.value, label: o.label })) ?? [];
/** `exp3` and `exp4` bands, as `/me` asks them (src/data/more-questions.ts). */
const HOURS = ["0", "lt1", "1-2", "2-4", "4-8", "8+"];
const LEARN = ["0", "lt1", "1-2", "2-4", "4+"];
const HOUR_LABEL: Record<string, string> = { "0": "none", lt1: "under 1 hour", "1-2": "1–2 hours", "2-4": "2–4 hours", "4-8": "4–8 hours", "8+": "more than 8 hours", "4+": "more than 4 hours" };

/** A count shown as "n of m", and the m it is out of. */
export interface Count { n: number; of: number }
/** A median band, and one count that gives it context. */
export interface Median { band: string; count: Count }

export interface TeamAnswers {
  /** People in the row with a profile, each once. */
  members: number;
  /** Of them, people who answered at least one of the four questions in the window. */
  answered: number;
  needed: number;
  /** The days the answers come from, or null when no one answered. */
  window: { from: string; to: string } | null;
  /** EXP-01: median weekly hours saved; count = saving 1 hour or more. */
  saved: Median | null;
  /** EXP-02: answering 4 or 5 to "I feel safe to experiment and fail with AI in my team." */
  safe: Count | null;
  /** EXP-03: spending 4 hours or more a week reviewing, correcting or managing AI output. */
  fixing: Count | null;
  /** EXP-04: median hours a week set aside to learn; count = none set aside. */
  learning: Median | null;
  /** "Your situation": null until MIN_ANSWERS people answered. */
  situation: Situation | null;
}

export interface Situation {
  /** Whose last month was not typical (`c2`): admin, leave or new. */
  light: Count;
  /** "What would help most?", most picked first, at most three, ties in the question's order. */
  needs: { label: string; n: number }[];
  /** How many people picked anything under "What would help most?". */
  needsFrom: number;
  /** Wins and frustrations, without who wrote them. */
  words: { kind: "win" | "pain"; text: string }[];
  /** All words written, of which `words` shows up to MAX_WORDS. */
  wordsTotal: number;
}

const str = (a: Answers, id: string) => (typeof a[id] === "string" ? (a[id] as string).trim() : "");

/** The middle band of answers in band order (the lower middle for an even count), as its label. */
function medianBand(values: string[], order: string[], label: (v: string) => string): string {
  const sorted = values.filter((v) => order.includes(v)).sort((a, b) => order.indexOf(a) - order.indexOf(b));
  return label(sorted[Math.floor((sorted.length - 1) / 2)]);
}

/** Answers to one question, or null under MIN_ANSWERS: the only gate every number below goes through. */
function gate(people: Answers[], id: string, valid: (v: string) => boolean): string[] | null {
  const values = people.map((a) => str(a, id)).filter(valid);
  return values.length >= MIN_ANSWERS ? values : null;
}

const day = (iso: string) => iso.slice(0, 10);

/** "More questions" counts for one row of `/team`: each person's latest profile in the row's teams counts once. */
export function teamAnswers(records: readonly Response[], unit: Pick<TeamUnit, "teams">): TeamAnswers {
  const teams = new Set(unit.teams);
  const people = latestPerPerson([...records]).filter((r) => teams.has(r.team));
  const KPI_IDS = ["d1", "exp2", "exp3", "exp4"];
  const withAny = people.filter((r) => KPI_IDS.some((id) => str(r.answers, id)));
  const newest = withAny.map((r) => r.submittedAt).sort().at(-1);
  const since = newest ? new Date(Date.parse(newest) - ANSWER_DAYS * 86_400_000).toISOString() : "";
  const inWindow = withAny.filter((r) => r.submittedAt >= since);
  const answers = inWindow.map((r) => r.answers);
  const empty = { members: people.length, answered: inWindow.length, needed: MIN_ANSWERS };
  const window = inWindow.length ? { from: day(inWindow.map((r) => r.submittedAt).sort()[0]), to: day(newest!) } : null;

  const d1Order = bands("d1").map((b) => b.value);
  const d1Label = (v: string) => bands("d1").find((b) => b.value === v)!.label.toLowerCase();
  const saved = gate(answers, "d1", (v) => d1Order.includes(v));
  const safe = gate(answers, "exp2", (v) => ["1", "2", "3", "4", "5"].includes(v));
  const fixing = gate(answers, "exp3", (v) => HOURS.includes(v));
  const learning = gate(answers, "exp4", (v) => LEARN.includes(v));

  return {
    ...empty, window,
    saved: saved && { band: medianBand(saved, d1Order, d1Label), count: { n: saved.filter((v) => !["0", "lt1"].includes(v)).length, of: saved.length } },
    safe: safe && { n: safe.filter((v) => v === "4" || v === "5").length, of: safe.length },
    fixing: fixing && { n: fixing.filter((v) => v === "4-8" || v === "8+").length, of: fixing.length },
    learning: learning && { band: medianBand(learning, LEARN, (v) => HOUR_LABEL[v]), count: { n: learning.filter((v) => v === "0").length, of: learning.length } },
    situation: inWindow.length >= MIN_ANSWERS ? situationOf(answers) : null,
  };
}

function situationOf(answers: Answers[]): Situation {
  const c2 = answers.map((a) => str(a, "c2")).filter(Boolean);
  const helpOptions = bands("needs");
  const picks = answers.map((a) => (Array.isArray(a.needs) ? a.needs : []));
  const needs = helpOptions.map((o) => ({ label: o.label, n: picks.filter((p) => p.includes(o.value)).length }))
    .filter((x) => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 3);
  // Sorted by text, not by person, then wins and frustrations taken in turn: the order can't be matched to a profile.
  const said = (kind: "win" | "pain") => answers.map((a) => str(a, kind)).filter(Boolean).sort((a, b) => a.localeCompare(b)).map((text) => ({ kind, text }));
  const wins = said("win");
  const pains = said("pain");
  const words = Array.from({ length: Math.max(wins.length, pains.length) }, (_, i) => [wins[i], pains[i]]).flat().filter((w) => !!w);
  return {
    light: { n: c2.filter((v) => v !== "typical").length, of: c2.length },
    needs, needsFrom: picks.filter((p) => p.length > 0).length,
    words: words.slice(0, MAX_WORDS), wordsTotal: words.length,
  };
}
