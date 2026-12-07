// Developer tip catalogue. In the real repo this lives in content/tips.yml and is reviewed against the GitHub Copilot changelog.
import { lowContext, type PillarId, type PillarScores, type Response } from "@/data/assessment";
import { fluencyOf } from "@/data/fluency";

export const CATALOG_VERSION = "2026.12";
export const CATALOG_REVIEWED = "2026-12-06";
/** A tip not reviewed for this many days is marked "Needs review". */
export const REVIEW_DAYS = 90;
export const CHANGELOG_URL = "https://github.blog/changelog/label/copilot/";

export type GoalId = "agents" | "credits" | "repo" | "customise" | "ship" | "automate";
export type FeatureStatus = "GA" | "Preview" | "New" | "Practice";

export interface Tip {
  id: string;
  title: string;
  goals: GoalId[];
  pillar?: PillarId;
  /** Feature the tip introduces; skipped when the person already uses it. */
  feature?: string;
  status: FeatureStatus;
  /** Practice minutes for the first try. */
  minutes: number;
  when: (r: Response) => boolean;
  why: (r: Response) => string;
  steps: string[];
  check: string;
  learn: { label: string; query: string };
  reviewed: string;
  source: string;
}

const a = (r: Response, id: string) => r.answers[id];
// A feature counts as used when ticked in the form or seen in the AI Fluency file.
const FILE_USE: Record<string, (r: Response) => boolean> = {
  mcp: (r) => (fluencyOf(r)?.signals?.mcpCalls ?? 0) > 0,
  cli: (r) => (fluencyOf(r)?.signals?.surfaces?.cli ?? 0) > 0,
  app: (r) => (fluencyOf(r)?.signals?.surfaces?.cliApp ?? 0) > 0,
  agent: (r) => (fluencyOf(r)?.signals?.surfaces?.agent ?? 0) > 0,
};
const uses = (r: Response, f: string) => ((a(r, "a1") as string[] | undefined) ?? []).includes(f) || !!FILE_USE[f]?.(r);
const stage = (r: Response, id: string) => ["skeptic", "explorer", "collaborator", "strategist"].indexOf(String(a(r, id)));
const agree = (r: Response, id: string) => Number(a(r, id) ?? 0);

export const TIPS: Tip[] = [
  {
    id: "agent-first-task", title: "Do one real backlog task with agent mode", goals: ["agents"], pillar: "adoption", feature: "agent", status: "GA", minutes: 60,
    when: (r) => !uses(r, "agent"),
    why: () => "You don't use agent mode yet. Most of the value beyond completion starts here.",
    steps: ["Pick a small, well-understood item: a bug fix, a test gap or a refactor.", "Describe the goal, the files involved and how to verify it.", "Let the agent work, review every change, and run the tests."],
    check: "The change is merged with no more rework than a normal PR.",
    learn: { label: "Agent mode in your IDE", query: "copilot agent mode" }, reviewed: "2026-12-06", source: "GitHub Docs",
  },
  {
    id: "delegate-issue", title: "Delegate a small issue to the coding agent", goals: ["agents", "automate"], pillar: "adoption", feature: "cloud", status: "GA", minutes: 30,
    when: (r) => uses(r, "agent") && !uses(r, "cloud"),
    why: () => "You use agent mode in the IDE but haven't handed work to the coding agent. It works while you do something else.",
    steps: ["Choose an issue with clear acceptance criteria.", "Assign it to Copilot and add any context in the issue.", "Review the pull request like a colleague's."],
    check: "You review the agent's PR instead of writing the change yourself.",
    learn: { label: "Copilot coding agent", query: "copilot coding agent assign issue" }, reviewed: "2026-12-06", source: "GitHub Docs",
  },
  {
    id: "cli-terminal", title: "Use Copilot CLI or the Copilot app for one terminal task", goals: ["agents", "automate"], pillar: "adoption", feature: "cli", status: "GA", minutes: 30,
    when: (r) => !uses(r, "cli") && !uses(r, "app") && stage(r, "f3") >= 1,
    why: () => "You're comfortable with agents in the editor. The CLI and Copilot app suit scripted, multi-repo and ops work.",
    steps: ["Pick a chore you normally script: a dependency bump, a log search, a release note.", "Run it through Copilot CLI or the Copilot app and approve each step.", "Save the prompt if you'll repeat it."],
    check: "One recurring chore takes less of your time.",
    learn: { label: "Copilot CLI", query: "github copilot cli" }, reviewed: "2026-12-06", source: "GitHub Docs",
  },
  {
    id: "model-per-task", title: "Write down your model-per-task rule", goals: ["credits"], pillar: "models", status: "Practice", minutes: 30,
    when: (r) => ["same", "many", "unknown"].includes(String(a(r, "m1"))) || agree(r, "m2") <= 3,
    why: (r) => a(r, "m1") === "same" ? "You use one model for everything. Routine work often runs fine on Auto or a cheaper model." : a(r, "m1") === "many" ? "You try many models. A short rule stops experiments from costing credits." : "Knowing which model suits which task saves credits without losing quality.",
    steps: ["List your three most common task types.", "For each, try Auto, a fast model and a reasoning model once.", "Write one line per task type and pin it in your notes or repo docs."],
    check: "Your credit use per week drops or stays flat while output stays the same.",
    learn: { label: "Choosing a model", query: "copilot choose ai model" }, reviewed: "2026-12-06", source: "GitHub Docs",
  },
  {
    id: "credit-check", title: "Check your credit use once a week", goals: ["credits"], pillar: "usage", status: "Practice", minutes: 30,
    when: (r) => agree(r, "u2") <= 3 || ["unknown", "stop"].includes(String(a(r, "u3"))),
    why: (r) => a(r, "u3") === "stop" ? "You stop when close to your budget. If the work is valuable, that loses more than it saves." : "You aren't sure where you stand on credits during the month.",
    steps: ["Open your page in the GitHub Copilot User Level Metrics Viewer.", "Note your usage at the same time each week.", "If you'll run out before month-end on valuable work, talk to your lead early."],
    check: "You know your position mid-month without looking it up.",
    learn: { label: "Copilot premium requests", query: "copilot premium requests" }, reviewed: "2026-12-06", source: "GitHub Docs",
  },
  {
    id: "refresh-instructions", title: "Refresh your repo's Copilot instructions", goals: ["repo", "customise"], pillar: "readiness", status: "GA", minutes: 60,
    when: (r) => ["no", "outdated", "unknown"].includes(String(a(r, "r1"))) || agree(r, "r3") <= 2,
    why: (r) => a(r, "r1") === "no" ? "Your repo has no Copilot instructions, the most common reason for suggestions that ignore your conventions." : "Outdated instructions teach Copilot old tooling and structure.",
    steps: ["Ask the agent to compare the instructions file with changes since its last update.", "Keep what is true, remove what isn't, add build, test and structure rules.", "Open a PR so the team reviews it."],
    check: "Suggestions follow your current conventions without reminders.",
    learn: { label: "Repository custom instructions", query: "repository custom instructions copilot" }, reviewed: "2026-12-06", source: "GitHub Docs",
  },
  {
    id: "first-skill", title: "Turn one repeated prompt into a prompt file or skill", goals: ["customise", "automate"], pillar: "fluency", status: "GA", minutes: 60,
    when: (r) => stage(r, "f5") <= 1 || ["none", "unused", "unknown"].includes(String(a(r, "r2"))),
    why: () => "You repeat instructions by hand. A prompt file or skill makes them reusable for you and the team.",
    steps: ["Find a prompt you've typed three times this month.", "Save it as a prompt file or skill in the repo with clear inputs.", "Show it at the next stand-up or sprint review."],
    check: "Someone other than you uses it.",
    learn: { label: "Prompt files and agent skills", query: "copilot prompt files agent skills" }, reviewed: "2026-12-06", source: "GitHub Docs",
  },
  {
    id: "context-first", title: "Give Copilot the right context before you ask", goals: ["repo", "agents"], pillar: "fluency", status: "Practice", minutes: 30,
    when: (r) => stage(r, "f2") <= 1,
    why: () => "You rate your context engineering as early. Better context is the cheapest way to better answers.",
    steps: ["Before asking, add the relevant files or selection explicitly.", "State the goal, constraints and how to verify.", "Compare the answer with how you asked before."],
    check: "Fewer follow-up corrections per task.",
    learn: { label: "Prompting and context", query: "copilot chat context prompt engineering" }, reviewed: "2026-12-06", source: "GitHub Docs",
  },
  {
    id: "review-first-pass", title: "Use Copilot code review as the first pass", goals: ["ship"], pillar: "delivery", feature: "review", status: "GA", minutes: 30,
    when: (r) => !uses(r, "review") || agree(r, "d4") >= 4,
    why: (r) => agree(r, "d4") >= 4 ? "Waiting for review slows you down. An automatic first pass lets reviewers focus on design." : "You don't use Copilot code review yet.",
    steps: ["Request a Copilot review on your next PR before asking a colleague.", "Fix or answer its comments.", "Then request the human review."],
    check: "Human reviews need fewer rounds.",
    learn: { label: "Copilot code review", query: "copilot code review" }, reviewed: "2026-12-06", source: "GitHub Docs",
  },
  {
    id: "trim-tools", title: "Switch off tools you don't need per task", goals: ["agents", "credits"], pillar: "fluency", feature: undefined, status: "Practice", minutes: 30,
    when: (r) => uses(r, "mcp") && stage(r, "f4") <= 2,
    why: () => "You use MCP servers. Too many active tools cost context and make the agent pick the wrong one.",
    steps: ["List the tools active in your agent session.", "Switch off the ones this task doesn't need.", "Compare speed and accuracy on the next task."],
    check: "The agent picks the right tool first time more often.",
    learn: { label: "MCP servers in Copilot", query: "copilot mcp servers tools" }, reviewed: "2026-12-06", source: "GitHub Docs",
  },
  {
    id: "automations", title: "Try Copilot Automations for one recurring chore", goals: ["automate"], pillar: "adoption", feature: "automations", status: "New", minutes: 60,
    when: (r) => !uses(r, "automations") && stage(r, "f3") >= 2,
    why: () => "You work well with agents. Copilot Automations run shared, recurring workflows for the team.",
    steps: ["Pick a weekly chore: dependency updates, triage, report.", "Set it up as an automation with clear limits and cost controls.", "Review its output for two weeks before relying on it."],
    check: "The chore runs without you starting it.",
    learn: { label: "Copilot Automations", query: "copilot automations" }, reviewed: "2026-12-06", source: "GitHub changelog, 28 Oct 2026",
  },
  {
    id: "agentic-workflows", title: "Run a GitHub Agentic Workflow in Actions", goals: ["automate"], pillar: "adoption", feature: "agentic", status: "GA", minutes: 120,
    when: (r) => !uses(r, "agentic") && stage(r, "f3") >= 2 && uses(r, "cloud"),
    why: () => "You already delegate to the coding agent. Agentic Workflows bring agents into your CI with guardrails.",
    steps: ["Choose a repo task triggered by an event: issue labelled, PR opened.", "Write the workflow and run it on a test repo.", "Agree review rules with the team before turning it on widely."],
    check: "A routine repo task is handled by the workflow with human review.",
    learn: { label: "GitHub Agentic Workflows", query: "github agentic workflows" }, reviewed: "2026-12-06", source: "GitHub changelog, 28 Oct 2026",
  },
  {
    id: "fluency-extension", title: "Install the AI Engineering Fluency extension", goals: [], pillar: "fluency", status: "Practice", minutes: 30,
    when: (r) => a(r, "f7") === "no",
    why: () => "It shows your fluency score, token use and coaching tips from your real sessions, on your machine.",
    steps: ["Install AI Engineering Fluency in VS Code.", "Use Copilot normally for a week.", "Follow the coaching tip for your weakest category."],
    check: "You know your weakest fluency category.",
    learn: { label: "AI Engineering Fluency", query: "ai engineering fluency extension" }, reviewed: "2026-12-06", source: "VS Code Marketplace",
  },
  {
    id: "practice-slot", title: "Book a fixed practice slot", goals: [], pillar: "enablement", status: "Practice", minutes: 30,
    when: (r) => agree(r, "n1") <= 2,
    why: () => "You don't have enough time to learn. A fixed slot works better than waiting for a quiet week.",
    steps: ["Agree a slot with your lead, for example 2 hours per sprint.", "Put it in your calendar as a meeting.", "Use it for one tip from this plan."],
    check: "The slot survives a busy sprint.",
    learn: { label: "Copilot learning resources", query: "github copilot get started" }, reviewed: "2026-12-06", source: "Practice",
  },
];

export const docsUrl = (query: string) => `https://docs.github.com/en/search?query=${encodeURIComponent(query)}`;

export function needsReview(tip: Tip, now = Date.now()): boolean {
  return now - new Date(`${tip.reviewed}T00:00:00Z`).getTime() > REVIEW_DAYS * 86_400_000;
}

export interface PlannedTip { tip: Tip; goalMatch: boolean; fits: boolean }

/**
 * Picks up to 3 tips (1 in a light or atypical month):
 * 1) only tips whose condition matches the answers, for switched-on perspectives, for features not already used;
 * 2) ranked by chosen goals first, then by how low the related perspective scores;
 * 3) tips longer than the person's weekly practice time go last.
 */
export function growthPlan(r: Response, scores: PillarScores, pillars: PillarId[], skip: Set<string>): PlannedTip[] {
  const goals = ((r.answers.goals as string[] | undefined) ?? []) as GoalId[];
  const time = Number(r.answers.ptime ?? 60);
  const limit = lowContext(r) ? 1 : 3;
  return TIPS
    .filter((t) => !skip.has(t.id) && (!t.pillar || pillars.includes(t.pillar)) && (!t.feature || !uses(r, t.feature)) && t.when(r))
    .map((t) => {
      const goalMatch = t.goals.some((g) => goals.includes(g));
      const fits = t.minutes <= time;
      const gap = t.pillar ? 100 - (scores[t.pillar] ?? 100) : 0;
      return { tip: t, goalMatch, fits, rank: (goalMatch ? 1000 : 0) + (fits ? 200 : 0) + gap };
    })
    .sort((x, y) => y.rank - x.rank)
    .slice(0, limit)
    .map(({ tip, goalMatch, fits }) => ({ tip, goalMatch, fits }));
}
