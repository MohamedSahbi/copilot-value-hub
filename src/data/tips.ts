// Developer tips for `/me` (B5a PR 2, ADR-0057). Each tip reads only what `/me` has: the 14 answers of "Where am I
// with AI?", the "More questions" answers, and the person's own files (usage days from the usage export, the AI
// Fluency file). Files win over answers: a tip that the usage export can decide never falls back to an answer.
// Each tip that fires says which file or answer picked it, so nothing is a black box (DESIGN.md, The Open Ledger).
// Reviewed against the GitHub Copilot changelog; in the real repo this would live in content/tips.yml.
import type { Answers } from "@/data/assessment";
import type { Surface, ToolActivityDay } from "@/data/canonical";
import type { FluencySummary } from "@/data/fluency";
import { CHECK_ITEMS, SCALE, type QuadrantId } from "@/data/self-check";

export const CATALOG_VERSION = "2026.12.2";
export const CATALOG_REVIEWED = "2026-12-11";
/** A tip not reviewed for this many days is marked "Needs review". */
export const REVIEW_DAYS = 90;
export const CHANGELOG_URL = "https://github.blog/changelog/label/copilot/";
/** Days of usage a tip reads: the latest 28 in the person's rows, as the phase card does. */
export const USAGE_WINDOW_DAYS = 28;

export type FeatureStatus = "GA" | "Preview" | "New" | "Practice";
/** Where the reason for a tip comes from, named on the card. */
export type ReasonSource = "usage" | "answer" | "more" | "fluency";
export const SOURCE_LABEL: Record<ReasonSource, string> = {
  usage: "Usage export", answer: "Your answer", more: "More questions", fluency: "AI Fluency file",
};

export interface Reason { source: ReasonSource; text: string }

/** What `/me` knows about the person, for the tips. */
export interface TipData {
  /** The latest result's answers to the 14 questions, 0 to 4 by id (`af*`, `eb*`). */
  check: Readonly<Record<string, number>>;
  /** The "More questions" answers. */
  more: Answers;
  /** The person's own usage days, every tool. Empty when no usage export is loaded. */
  days: readonly ToolActivityDay[];
  /** The person's AI Fluency files, merged. Undefined when none is loaded. */
  fluency?: FluencySummary;
  /** The latest result's quadrant, when both axes have a score. */
  quadrant?: QuadrantId;
  /** The latest result's agentic fluency score, 0 to 100. */
  fluencyScore?: number | null;
  /**
   * Set by `pickTips` for a tip that suits the result: an answer one step higher ("Weekly", "Often true") still picks
   * it, so every result gets its next steps (spec section 7), not only people with low answers.
   */
  suits?: boolean;
}

export interface Tip {
  id: string;
  title: string;
  /** Results this tip suits (spec section 7, next-step content): these come first for people with that result. */
  fits: QuadrantId[];
  status: FeatureStatus;
  /** Practice minutes for the first try. */
  minutes: number;
  /** Why this tip is for the person, or null when it isn't. */
  when: (d: TipData, u: Usage | undefined) => Reason | null;
  steps: string[];
  check: string;
  learn: { label: string; query: string };
  reviewed: string;
  source: string;
}

/** The person's usage in the latest window: days with any use, and days with each surface. */
export interface Usage { days: number; on: (s: Surface) => number; /** The export's last day: reasons name it, so an old export doesn't read as today (PR #79 review). */ end: string }

export function usageOf(days: readonly ToolActivityDay[]): Usage | undefined {
  if (!days.length) return undefined;
  const end = days.reduce((m, d) => (d.date > m ? d.date : m), days[0].date);
  const from = new Date(Date.parse(`${end}T00:00:00Z`) - (USAGE_WINDOW_DAYS - 1) * 86_400_000).toISOString().slice(0, 10);
  const recent = days.filter((d) => d.date >= from && d.date <= end);
  const dates = (pick: (d: ToolActivityDay) => boolean) => new Set(recent.filter(pick).map((d) => d.date)).size;
  return { days: dates(() => true), on: (s) => dates((d) => d.surfaces.includes(s)), end };
}

/** ", to 27 Nov 2026": the usage export's last day. */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const upTo = (u: Usage) => { const [y, m, d] = u.end.split("-").map(Number); return `, to ${d} ${MONTHS[m - 1]} ${y}`; };

const ans = (d: TipData, id: string): number | undefined => (Number.isInteger(d.check[id]) ? d.check[id] : undefined);
/** "Never" or "Monthly" (fluency), "Rarely" or "Sometimes true" (fundamentals); one step higher for a tip that suits the result. */
const low = (d: TipData, id: string) => { const v = ans(d, id); return v !== undefined && v <= (d.suits ? 2 : 1); };
const stage = (d: TipData, qid: string) => d.fluency?.categories?.find((c) => c.qid === qid)?.stage;
const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

/** The question in a few words and the answer given: "I use AI code review…": Monthly. */
export function answerReason(d: TipData, id: string): Reason {
  const item = CHECK_ITEMS.find((i) => i.id === id)!;
  const words = item.text.split(" ");
  const short = words.length > 7 ? `${words.slice(0, 6).join(" ").replace(/[,.]$/, "")}…` : item.text.replace(/\.$/, "");
  return { source: "answer", text: `"${short}": ${SCALE[item.axis][ans(d, id) ?? 0]}.` };
}

const fluencyReason = (name: string, s: number): Reason => ({ source: "fluency", text: `${name}: stage ${s} of 4.` });
const agentDays = (u: Usage) => u.on("ide_agent") + u.on("cloud_agent");
const HOURS: Record<string, string> = { "0": "none", lt1: "under 1 hour", "1-2": "1–2 hours", "2-4": "2–4 hours", "4-8": "4–8 hours", "8+": "more than 8 hours", "4+": "more than 4 hours" };

export const TIPS: Tip[] = [
  {
    id: "agent-first-task", title: "Do one real backlog task with agent mode", fits: ["agentic", "steps"], status: "GA", minutes: 60,
    when: (d, u) => u ? (agentDays(u) === 0 ? { source: "usage", text: `No agent mode or cloud agent in your last ${days(u.days)} of use${upTo(u)}.` } : null)
      : low(d, "af1") ? answerReason(d, "af1") : null,
    steps: ["Pick a small, well-understood item: a bug fix, a test gap or a refactor.", "Describe the goal, the files involved and how to verify it.", "Let the agent work, review every change, and run the tests."],
    check: "The change is merged with no more rework than a normal PR.",
    learn: { label: "Agent mode in your IDE", query: "copilot agent mode" }, reviewed: "2026-12-11", source: "GitHub Docs",
  },
  {
    id: "delegate-issue", title: "Delegate a small issue to the cloud agent", fits: ["agentic", "lead"], status: "GA", minutes: 30,
    when: (_d, u) => u && u.on("ide_agent") > 0 && u.on("cloud_agent") === 0
      ? { source: "usage", text: `Agent mode on ${days(u.on("ide_agent"))}, the cloud agent on none, last ${USAGE_WINDOW_DAYS} days${upTo(u)}.` } : null,
    steps: ["Choose an issue with clear acceptance criteria.", "Assign it to Copilot and add any context in the issue.", "Review the pull request like a colleague's."],
    check: "You review the agent's PR instead of writing the change yourself.",
    learn: { label: "Copilot coding agent", query: "copilot coding agent assign issue" }, reviewed: "2026-12-11", source: "GitHub Docs",
  },
  {
    id: "parallel-agents", title: "Run two agent sessions in parallel on separate tasks", fits: ["lead"], status: "Practice", minutes: 60,
    when: (d) => d.quadrant === "lead" && low(d, "af4") ? answerReason(d, "af4") : null,
    steps: ["Pick two small tasks that touch different files.", "Start one with the cloud agent and one in your editor, or two cloud agent tasks.", "Review both before you merge either."],
    check: "Both changes merge, and reviewing them took less time than doing them one after the other.",
    learn: { label: "Copilot coding agent", query: "copilot coding agent" }, reviewed: "2026-12-11", source: "GitHub Docs",
  },
  {
    id: "cli-terminal", title: "Use Copilot CLI or the Copilot app for one terminal task", fits: ["lead", "agentic"], status: "GA", minutes: 30,
    when: (_d, u) => u && agentDays(u) > 0 && u.on("cli") === 0 && u.on("app") === 0
      ? { source: "usage", text: `No Copilot CLI or app in your last ${days(u.days)} of use${upTo(u)}.` } : null,
    steps: ["Pick a chore you normally script: a dependency bump, a log search, a release note.", "Run it through Copilot CLI or the Copilot app and approve each step.", "Save the prompt if you'll repeat it."],
    check: "One recurring chore takes less of your time.",
    learn: { label: "Copilot CLI", query: "github copilot cli" }, reviewed: "2026-12-11", source: "GitHub Docs",
  },
  {
    id: "review-first-pass", title: "Use Copilot code review as the first pass", fits: ["foundations", "lead"], status: "GA", minutes: 30,
    when: (d, u) => u ? (u.on("code_review_active") === 0 ? { source: "usage", text: `No Copilot code review in your last ${days(u.days)} of use${upTo(u)}.` } : null)
      : low(d, "af5") ? answerReason(d, "af5") : null,
    steps: ["Request a Copilot review on your next PR before asking a colleague.", "Fix or answer its comments.", "Then request the human review."],
    check: "Human reviews need fewer rounds.",
    learn: { label: "Copilot code review", query: "copilot code review" }, reviewed: "2026-12-11", source: "GitHub Docs",
  },
  {
    id: "refresh-instructions", title: "Refresh your repo's Copilot instructions", fits: ["agentic", "steps"], status: "GA", minutes: 60,
    when: (d) => (low(d, "af2") ? answerReason(d, "af2") : null),
    steps: ["Ask the agent to compare the instructions file with changes since its last update.", "Keep what is true, remove what isn't, add build, test and structure rules.", "Open a PR so the team reviews it."],
    check: "Suggestions follow your current conventions without reminders.",
    learn: { label: "Repository custom instructions", query: "repository custom instructions copilot" }, reviewed: "2026-12-11", source: "GitHub Docs",
  },
  {
    id: "first-skill", title: "Turn one repeated prompt into a prompt file or skill", fits: ["agentic", "foundations"], status: "GA", minutes: 60,
    when: (d) => { const s = stage(d, "f5"); return s !== undefined && s <= 1 ? fluencyReason("Customisation", s) : null; },
    steps: ["Find a prompt you've typed three times this month.", "Save it as a prompt file or skill in the repo with clear inputs.", "Show it at the next stand-up or sprint review."],
    check: "Someone other than you uses it.",
    learn: { label: "Prompt files and agent skills", query: "copilot prompt files agent skills" }, reviewed: "2026-12-11", source: "GitHub Docs",
  },
  {
    id: "share-skill", title: "Share a skill or prompt file with your team", fits: ["lead"], status: "Practice", minutes: 60,
    when: (d) => { const v = ans(d, "af2"); return d.quadrant === "lead" && v !== undefined && v >= 3 ? answerReason(d, "af2") : null; },
    steps: ["Pick the skill, prompt file or instructions that save you the most time.", "Move it to a shared repo with a short README: what it does, when to use it.", "Show it at a sprint review, or pair with someone who is starting out."],
    check: "Another person or team uses it.",
    learn: { label: "Prompt files and agent skills", query: "copilot prompt files agent skills" }, reviewed: "2026-12-11", source: "Practice",
  },
  {
    id: "context-first", title: "Give Copilot the right context before you ask", fits: ["steps", "agentic"], status: "Practice", minutes: 30,
    when: (d) => { const s = stage(d, "f2"); return s !== undefined ? (s <= 1 ? fluencyReason("Context engineering", s) : null) : low(d, "af8") ? answerReason(d, "af8") : null; },
    steps: ["Before asking, add the relevant files or selection explicitly.", "State the goal, constraints and how to verify.", "Compare the answer with how you asked before."],
    check: "Fewer follow-up corrections per task.",
    learn: { label: "Prompting and context", query: "copilot chat context prompt engineering" }, reviewed: "2026-12-11", source: "GitHub Docs",
  },
  {
    id: "model-per-task", title: "Write down your model-per-task rule", fits: ["agentic", "lead"], status: "Practice", minutes: 30,
    when: (d) => (low(d, "af6") ? answerReason(d, "af6") : null),
    steps: ["List your three most common task types.", "For each, try Auto, a fast model and a reasoning model once.", "Write one line per task type and pin it in your notes or repo docs."],
    check: "You pick a model in seconds, and the answers stay as good.",
    learn: { label: "Choosing a model", query: "copilot choose ai model" }, reviewed: "2026-12-11", source: "GitHub Docs",
  },
  {
    id: "trim-tools", title: "Switch off tools you don't need per task", fits: ["lead", "foundations"], status: "Practice", minutes: 30,
    when: (d) => {
      const s = stage(d, "f4");
      return (d.fluency?.signals?.mcpCalls ?? 0) > 0 && s !== undefined && s <= 2 ? fluencyReason("Tool usage", s) : null;
    },
    steps: ["List the tools active in your agent session.", "Switch off the ones this task doesn't need.", "Compare speed and accuracy on the next task."],
    check: "The agent picks the right tool first time more often.",
    learn: { label: "MCP servers in Copilot", query: "copilot mcp servers tools" }, reviewed: "2026-12-11", source: "GitHub Docs",
  },
  {
    id: "small-prs", title: "Keep each PR small enough to review in 30 minutes", fits: ["foundations", "steps"], status: "Practice", minutes: 30,
    when: (d) => (low(d, "eb4") ? answerReason(d, "eb4") : null),
    steps: ["Before you start, split the work into steps that each make sense on their own.", "Ask the agent for one step at a time, and open one PR per step.", "If a PR grows past a few hundred lines, split it before asking for review."],
    check: "Your reviewers answer within a day and ask for fewer changes.",
    learn: { label: "Helping others review your changes", query: "helping others review your changes" }, reviewed: "2026-12-11", source: "GitHub Docs",
  },
  {
    id: "tests-that-catch", title: "Write the test first, so it catches a wrong answer", fits: ["foundations", "steps"], status: "Practice", minutes: 30,
    when: (d) => (low(d, "eb3") ? answerReason(d, "eb3") : null),
    steps: ["Write the test from the requirement before any code, or ask the agent for it and read it first.", "Then let the agent make it pass.", "Break the code on purpose once, and check that the test fails."],
    check: "A test caught a wrong answer before review did.",
    learn: { label: "Writing tests with Copilot", query: "copilot write tests" }, reviewed: "2026-12-11", source: "GitHub Docs",
  },
  {
    id: "review-together", title: "Review one AI-assisted PR together with a colleague", fits: ["foundations"], status: "Practice", minutes: 60,
    when: (d) => {
      const tax = d.more.exp3;
      if (tax === "4-8" || tax === "8+") return { source: "more", text: `Reviewing or fixing AI output: ${HOURS[tax]} a week.` };
      return low(d, "eb5") ? answerReason(d, "eb5") : null;
    },
    steps: ["Pick one of your recent AI-assisted PRs.", "Walk a colleague through it and explain each change.", "Write down what the agent got wrong, and add it to your instructions or prompt."],
    check: "Your next AI-assisted PR needs less rework.",
    learn: { label: "Reviewing AI-generated code", query: "review ai generated code copilot" }, reviewed: "2026-12-11", source: "Practice",
  },
  {
    id: "practice-slot", title: "Book a fixed practice slot", fits: ["steps", "agentic"], status: "Practice", minutes: 30,
    when: (d) => {
      const t = d.more.exp4;
      return t === "0" || t === "lt1" ? { source: "more", text: `Time to learn and practise: ${HOURS[t]} a week.` } : null;
    },
    steps: ["Agree a slot with your lead, for example 2 hours per sprint.", "Put it in your calendar as a meeting.", "Use it for one tip from this list."],
    check: "The slot survives a busy sprint.",
    learn: { label: "Copilot learning resources", query: "github copilot get started" }, reviewed: "2026-12-11", source: "Practice",
  },
  {
    id: "automations", title: "Try Copilot Automations for one recurring chore", fits: ["lead"], status: "New", minutes: 60,
    when: (d, u) => u && u.on("cloud_agent") > 0 && (d.fluencyScore ?? 0) >= 50
      ? { source: "usage", text: `The cloud agent on ${days(u.on("cloud_agent"))} in the last ${USAGE_WINDOW_DAYS} days${upTo(u)}.` } : null,
    steps: ["Pick a weekly chore: dependency updates, triage, report.", "Set it up as an automation with clear limits and cost controls.", "Review its output for two weeks before relying on it."],
    check: "The chore runs without you starting it.",
    learn: { label: "Copilot Automations", query: "copilot automations" }, reviewed: "2026-12-11", source: "GitHub changelog, 28 Oct 2026",
  },
  {
    id: "agentic-workflows", title: "Run a GitHub Agentic Workflow in Actions", fits: ["lead"], status: "GA", minutes: 120,
    when: (d, u) => u && u.on("cloud_agent") > 0 && (d.fluencyScore ?? 0) >= 75
      ? { source: "usage", text: `The cloud agent on ${days(u.on("cloud_agent"))} in the last ${USAGE_WINDOW_DAYS} days${upTo(u)}.` } : null,
    steps: ["Choose a repo task triggered by an event: issue labelled, PR opened.", "Write the workflow and run it on a test repo.", "Agree review rules with the team before turning it on widely."],
    check: "A routine repo task is handled by the workflow with human review.",
    learn: { label: "GitHub Agentic Workflows", query: "github agentic workflows" }, reviewed: "2026-12-11", source: "GitHub changelog, 28 Oct 2026",
  },
  {
    id: "fluency-extension", title: "Install the AI Engineering Fluency extension", fits: [], status: "Practice", minutes: 30,
    when: (d) => (!d.fluency ? { source: "fluency", text: "No AI Fluency file loaded yet." } : null),
    steps: ["Install AI Engineering Fluency in VS Code.", "Use Copilot normally for a week.", "Add its file in Your files, and follow the coaching tip for your weakest category."],
    check: "You know your weakest AI Fluency category.",
    learn: { label: "AI Engineering Fluency", query: "ai engineering fluency extension" }, reviewed: "2026-12-11", source: "VS Code Marketplace",
  },
];

export const docsUrl = (query: string) => `https://docs.github.com/en/search?query=${encodeURIComponent(query)}`;

export function needsReview(tip: Tip, now = Date.now()): boolean {
  return now - new Date(`${tip.reviewed}T00:00:00Z`).getTime() > REVIEW_DAYS * 86_400_000;
}

/** Weekly learning time from "More questions" (EXP-04), in minutes; undefined when not answered. */
const LEARN_MINUTES: Record<string, number> = { "0": 0, lt1: 30, "1-2": 60, "2-4": 120, "4+": 240 };

export interface PickedTip { tip: Tip; reason: Reason; fitsResult: boolean; fitsTime: boolean }

/** How many tips show before "Show more": 3, or 1 in a month that wasn't typical ("Was last month typical?"). */
export function shownCount(more: Answers): number {
  const c2 = more.c2;
  return c2 === "admin" || c2 === "away" || c2 === "new" ? 1 : 3;
}

/**
 * Every tip whose data fires, not ticked yet, in order: tips that suit the result first, then tips that fit the
 * weekly learning time, then the catalogue's order. Each says which file or answer picked it.
 */
export function pickTips(d: TipData, marked: ReadonlySet<string>): PickedTip[] {
  const u = usageOf(d.days);
  const time = typeof d.more.exp4 === "string" ? LEARN_MINUTES[d.more.exp4] : undefined;
  return TIPS.flatMap((tip, i) => {
    if (marked.has(tip.id)) return [];
    const fitsResult = !!d.quadrant && tip.fits.includes(d.quadrant);
    const reason = tip.when({ ...d, suits: fitsResult }, u);
    if (!reason) return [];
    // Unanswered time never pushes a tip down; "none" still allows a 30-minute first try.
    const fitsTime = time === undefined || tip.minutes <= Math.max(time, 30);
    return [{ tip, reason, fitsResult, fitsTime, rank: (fitsResult ? 0 : 2) + (fitsTime ? 0 : 1), i }];
  })
    .sort((a, b) => a.rank - b.rank || a.i - b.i)
    .map(({ tip, reason, fitsResult, fitsTime }) => ({ tip, reason, fitsResult, fitsTime }));
}
