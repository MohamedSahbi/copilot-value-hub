// The developer's own result on "Where am I with AI?" (`/me`, step B1, ADR-0037, spec section 7).
// Two axes from 14 short questions about the last two weeks: agentic fluency (8) and engineering fundamentals (6).
// A first visit asks 6 of them (the quick pass) and shows a first result; "Sharpen this result" asks the other 8.
// Answers stay in the person's tab and their own profile file: no team view reads them (spec section 7, privacy).
// The thresholds are initial and untested (D-05, decision 166): they live here, in one place, so a pilot can change them.

export type Axis = "fluency" | "fundamentals";

export interface CheckItem {
  /** `af*` agentic fluency, `eb*` engineering fundamentals. Not `f*`: those are the older question bank's and the Fluency file's ids. */
  id: string;
  /** The spec's id (F1 … F8, B1 … B6), to trace each question back to section 7. */
  spec: string;
  axis: Axis;
  text: string;
  /** Asked in the quick pass. */
  quick: boolean;
}

export const CHECK_ITEMS: readonly CheckItem[] = [
  { id: "af1", spec: "F1", axis: "fluency", quick: true, text: "I hand the agent a whole task (an issue or a spec) instead of writing the code myself." },
  { id: "af2", spec: "F2", axis: "fluency", quick: true, text: "I write or update repo instructions, prompt files or skills so the agent follows our conventions." },
  { id: "af3", spec: "F3", axis: "fluency", quick: false, text: "I connect the agent to tools or context (MCP servers, docs, tickets)." },
  { id: "af4", spec: "F4", axis: "fluency", quick: false, text: "I run more than one agent session or cloud agent task in parallel." },
  { id: "af5", spec: "F5", axis: "fluency", quick: false, text: "I use AI code review and check its findings rather than accepting them." },
  { id: "af6", spec: "F6", axis: "fluency", quick: true, text: "I choose the model on purpose for the task." },
  { id: "af7", spec: "F7", axis: "fluency", quick: false, text: "I tried an AI feature I had never used before (in the last 30 days)." },
  { id: "af8", spec: "F8", axis: "fluency", quick: false, text: "When the output is wrong, I change the context or how I framed the task rather than giving up." },
  { id: "eb1", spec: "B1", axis: "fundamentals", quick: true, text: "I can explain every line I merge, including code the agent wrote." },
  { id: "eb2", spec: "B2", axis: "fundamentals", quick: false, text: "I break a problem into steps and decide the design before generating code." },
  { id: "eb3", spec: "B3", axis: "fundamentals", quick: false, text: "I write or ask for tests that would catch a wrong answer, not just tests that pass." },
  { id: "eb4", spec: "B4", axis: "fundamentals", quick: true, text: "My PRs are small enough for a colleague to review in under 30 minutes." },
  { id: "eb5", spec: "B5", axis: "fundamentals", quick: true, text: "Reviewers rarely send my AI-assisted PRs back for rework." },
  { id: "eb6", spec: "B6", axis: "fundamentals", quick: false, text: "I notice when generated code breaks an architecture rule or a security practice." },
];

export const CHECK_IDS: ReadonlySet<string> = new Set(CHECK_ITEMS.map((i) => i.id));
export const QUICK_ITEMS = CHECK_ITEMS.filter((i) => i.quick);
export const SHARPEN_ITEMS = CHECK_ITEMS.filter((i) => !i.quick);

/** Answer labels, 0 to 4. Fluency asks how often; fundamentals ask how true. */
export const SCALE: Record<Axis, readonly string[]> = {
  fluency: ["Never", "Monthly", "Weekly", "Several times a week", "Daily"],
  fundamentals: ["Rarely true", "Sometimes true", "Often true", "Mostly true", "Always true"],
};

export const AXIS_NAME: Record<Axis, string> = { fluency: "Agentic fluency", fundamentals: "Engineering fundamentals" };
export const AXIS_MEANING: Record<Axis, string> = {
  fluency: "How often you hand work to AI agents and shape how they work.",
  fundamentals: "How well you keep the code you merge understood, tested and easy to review.",
};

/** Initial thresholds, not yet tested with developers (spec section 7, D-05). Change them here only. */
export const THRESHOLDS = {
  /** Fluency counts as high from this score. */
  fluencyHigh: 50,
  /** Fundamentals count as strong from this score. */
  fundamentalsStrong: 60,
  /** Fluency stage from its lowest score. */
  stages: [
    { from: 75, name: "Strategist" },
    { from: 50, name: "Collaborator" },
    { from: 25, name: "Explorer" },
    { from: 0, name: "Skeptic" },
  ],
} as const;

export type QuadrantId = "lead" | "agentic" | "foundations" | "steps";

export interface Quadrant {
  id: QuadrantId;
  name: string;
  /** What the two axes say, in plain words. */
  meaning: string;
  /** One or two things to try next. */
  tips: readonly string[];
}

/** A tip as a tile: its first sentence as the title, the rest as the body. */
export function tipParts(tip: string): { title: string; body: string } {
  const [title, ...rest] = tip.trim().split(/(?<=\.)\s+/);
  return { title, body: rest.join(" ") };
}

export const QUADRANTS: Record<QuadrantId, Quadrant> = {
  lead: {
    id: "lead", name: "Lead and orchestrate", meaning: "Strong fundamentals and high agentic fluency.",
    tips: [
      "Run two agent sessions in parallel on separate tasks, and review both before you merge.",
      "Write a shared skill or prompt file for your team, or pair with someone who is starting out.",
    ],
  },
  agentic: {
    id: "agentic", name: "Go agentic", meaning: "Strong fundamentals, and early with agents.",
    tips: [
      "Use agent mode on a real ticket this week, from the issue to the PR.",
      "Hand one small task to the cloud agent, then show the result to a colleague.",
    ],
  },
  foundations: {
    id: "foundations", name: "Strengthen foundations", meaning: "High agentic fluency, with fundamentals still developing.",
    tips: [
      "Keep each PR small enough to review in 30 minutes, and write the test first.",
      "Review one AI-assisted PR together with a colleague. Slow down before you scale up.",
    ],
  },
  steps: {
    id: "steps", name: "Grow step by step", meaning: "Early with agents, with fundamentals still developing.",
    tips: [
      "Ask AI to explain code before you ask it to write code, and keep only what you understand.",
      "Ask your lead for protected learning time each sprint, and someone to learn with.",
    ],
  },
};

/** One time the person answered: the day (YYYY-MM-DD) and each answer, 0 to 4, by item id. */
export interface SelfCheck {
  date: string;
  answers: Record<string, number>;
}

export interface CheckResult {
  date: string;
  /** 0 to 100, or null when no question of that axis was answered. */
  fluency: number | null;
  fundamentals: number | null;
  stage: string | null;
  quadrant: Quadrant | null;
  /** Questions answered, of 14. */
  answered: number;
  /** True until all 14 questions are answered: the result is a first one ("Sharpen this result"). */
  provisional: boolean;
}

/** True for a whole number from 0 to 4. */
export function isAnswer(x: unknown): x is number {
  return typeof x === "number" && Number.isInteger(x) && x >= 0 && x <= 4;
}

/** An axis score: sum of answers ÷ (4 × answered) × 100, rounded. Null when none of its questions was answered. */
export function axisScore(answers: Readonly<Record<string, number>>, axis: Axis): number | null {
  const vals = CHECK_ITEMS.filter((i) => i.axis === axis && Object.hasOwn(answers, i.id) && isAnswer(answers[i.id])).map((i) => answers[i.id]);
  if (!vals.length) return null;
  return Math.round((vals.reduce((a, b) => a + b, 0) / (4 * vals.length)) * 100);
}

export function stageOf(fluency: number): string {
  return THRESHOLDS.stages.find((s) => fluency >= s.from)!.name;
}

export function quadrantOf(fluency: number, fundamentals: number): Quadrant {
  const high = fluency >= THRESHOLDS.fluencyHigh;
  const strong = fundamentals >= THRESHOLDS.fundamentalsStrong;
  return QUADRANTS[strong ? (high ? "lead" : "agentic") : high ? "foundations" : "steps"];
}

/**
 * What a person shares with their lead from "Where am I with AI?" when they tick it in the profile file dialog (B3c,
 * spec section 7): the day, the result's name and the Fluency stage. Never the answers or the phase goal (D-10).
 */
export interface SharedResult {
  date: string;
  quadrant: QuadrantId;
  stage: string | null;
}

export const STAGE_NAMES: readonly string[] = THRESHOLDS.stages.map((s) => s.name);

/** The latest result as it is shared with the lead, or undefined when there is none with a result yet. */
export function sharedResultOf(checks: readonly SelfCheck[] | undefined): SharedResult | undefined {
  const last = checks?.length ? resultOf(checks[checks.length - 1]) : undefined;
  return last?.quadrant ? { date: last.date, quadrant: last.quadrant.id, stage: last.stage } : undefined;
}

export function resultOf(check: SelfCheck): CheckResult {
  const fluency = axisScore(check.answers, "fluency");
  const fundamentals = axisScore(check.answers, "fundamentals");
  const answered = CHECK_ITEMS.filter((i) => Object.hasOwn(check.answers, i.id) && isAnswer(check.answers[i.id])).length;
  return {
    date: check.date, fluency, fundamentals,
    stage: fluency === null ? null : stageOf(fluency),
    quadrant: fluency === null || fundamentals === null ? null : quadrantOf(fluency, fundamentals),
    answered, provisional: answered < CHECK_ITEMS.length,
  };
}

/**
 * Every result the person has, one per day, oldest first. Later lists win for the same day, so a result answered
 * in this tab replaces the one a profile file holds for that day.
 */
export function mergeChecks(...lists: readonly (readonly SelfCheck[] | undefined)[]): SelfCheck[] {
  const byDay = new Map<string, SelfCheck>();
  for (const list of lists) for (const c of list ?? []) byDay.set(c.date, c);
  return [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** Adds answers to a day's result (a new one, or "Sharpen this result" on the latest). */
export function withAnswers(checks: readonly SelfCheck[], date: string, answers: Readonly<Record<string, number>>): SelfCheck[] {
  const cur = checks.find((c) => c.date === date);
  return mergeChecks(checks, [{ date, answers: { ...(cur?.answers ?? {}), ...answers } }]);
}

export interface Change {
  /** The result before the latest one. */
  before: CheckResult;
  latest: CheckResult;
  /** Latest minus before, per axis. Null when either side has no score. */
  fluency: number | null;
  fundamentals: number | null;
}

/** The change from the result before the latest one. Undefined with fewer than two results. */
export function changeSince(checks: readonly SelfCheck[]): Change | undefined {
  if (checks.length < 2) return undefined;
  const before = resultOf(checks[checks.length - 2]);
  const latest = resultOf(checks[checks.length - 1]);
  const diff = (a: number | null, b: number | null) => (a === null || b === null ? null : a - b);
  return { before, latest, fluency: diff(latest.fluency, before.fluency), fundamentals: diff(latest.fundamentals, before.fundamentals) };
}

/** Days between two YYYY-MM-DD days. */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

/** Results compare best about a month apart (spec section 7): the gap before the next one is suggested, never forced. */
export const SUGGESTED_GAP_DAYS = 28;
