import type { FluencySummary } from "@/data/fluency";
import { cleanCircleName, isVisibility, type Visibility } from "@/data/circle";
import { DEFAULT_DEPARTMENT_FLOOR, DEFAULT_TEAM_FLOOR, isFloor, type Floor } from "@/data/floors";
import { cleanSuffix } from "@/data/matching";
import { cleanHandle, cleanMembers, type Member } from "@/data/roster";
export type { FluencySummary } from "@/data/fluency";
import type { SelfCheck, SharedResult } from "@/data/self-check";
import type { PhaseGoal } from "@/data/my-phase";

// Question bank, scoring, tips and sample responses for the Copilot value self-assessment.

export type PillarId =
  | "usage"
  | "models"
  | "adoption"
  | "fluency"
  | "delivery"
  | "readiness"
  | "experience"
  | "enablement";

export const PILLARS: { id: PillarId; label: string; short: string }[] = [
  { id: "usage", label: "Credits & usage", short: "Usage" },
  { id: "models", label: "Model choice", short: "Models" },
  { id: "adoption", label: "Feature adoption", short: "Adoption" },
  { id: "fluency", label: "AI fluency", short: "Fluency" },
  { id: "delivery", label: "Delivery value", short: "Delivery" },
  { id: "readiness", label: "Repo readiness", short: "Repo" },
  { id: "experience", label: "Experience", short: "Experience" },
  { id: "enablement", label: "Time & enablement", short: "Enablement" },
];

export const ROLES = ["Developer", "Tech lead", "Engineering manager", "Engineering VP / Director"] as const;
export type Role = (typeof ROLES)[number];
export const SENIORITY = ["Junior", "Medior", "Senior", "Principal"] as const;
export const ENVIRONMENTS = ["VS Code", "Visual Studio", "JetBrains", "Copilot CLI / Copilot app", "Other"] as const;

export type Audience = "dev" | "lead" | "exec";
export function audienceOf(role: string): Audience {
  if (role === "Engineering VP / Director") return "exec";
  if (role === "Tech lead" || role === "Engineering manager") return "lead";
  return "dev";
}

export type QuestionKind = "single" | "multi" | "scale" | "stars" | "text" | "number";
export interface Option {
  value: string;
  label: string;
  score?: number;
  hint?: string;
}
export interface Question {
  id: string;
  section: string;
  kind: QuestionKind;
  prompt: string;
  pillar?: PillarId;
  options?: Option[];
  reverse?: boolean;
  maxPoints?: number;
  leadersOnly?: boolean;
  optional?: boolean;
  /** Unscored question that is hidden when this pillar is switched off. */
  gate?: PillarId;
  /** Leader mindset statement; asked and scored only when mindset questions are on. */
  mindset?: boolean;
  /** Multi-choice: maximum number of options a person can pick. */
  maxPick?: number;
  /** Shown and kept only when another answer has this value, for example "About how many?" under "More than 8 hours". */
  when?: { id: string; value: string };
  /** Number questions: the allowed range. */
  min?: number;
  max?: number;
  /** Experience lens (ADR-0003): which part of the lens an agree statement feeds. Unscored unless it has a pillar. */
  lens?: Lens;
}

export type Lens = "confidence" | "trust" | "frustration" | "flow";
/**
 * Version of this question bank (ADR-0016). Each new profile records it.
 * 2 (step 4b): adds "About how many?" (d1x) and the unscored Experience lens statements x1-x3; scores are unchanged,
 * so version 1 and 2 profiles compare directly. Profiles without a version are version 1.
 * 3 (B5a, Q2 F4): `/me` question eb5 is worded positively ("My AI-assisted PRs pass review without major rework"
 * instead of "Reviewers rarely send my AI-assisted PRs back for rework"). Same direction on the same "Rarely true …
 * Always true" scale, so earlier answers compare directly. The 42 questions below are no longer asked on `/me`: it asks
 * what the KPIs need beyond its 14 questions and four of context, in `more-questions.ts` (time saved `d1`/`d1x`
 * as before, the new `exp2` to `exp4`, and `c2`, `needs`, `win`, `pain` as before). Profiles with older answers still load and read as before.
 */
export const QUESTION_BANK_VERSION = 3;

export const AGREE = ["Strongly disagree", "Disagree", "Neutral", "Agree", "Strongly agree"];

const STAGES = (hints: [string, string, string, string]): Option[] => [
  { value: "skeptic", label: "Skeptic", score: 10, hint: hints[0] },
  { value: "explorer", label: "Explorer", score: 40, hint: hints[1] },
  { value: "collaborator", label: "Collaborator", score: 70, hint: hints[2] },
  { value: "strategist", label: "Strategist", score: 100, hint: hints[3] },
];

export const SECTIONS = [
  "Work context",
  "Credits & usage",
  "Model choice",
  "Feature adoption",
  "AI fluency",
  "Delivery value",
  "Repo readiness",
  "Experience",
  "Time & enablement",
  "Your growth",
  "Your words",
];

export const QUESTIONS: Question[] = [
  {
    id: "c1", section: "Work context", kind: "single",
    prompt: "Last month, how much of your time was hands-on engineering (coding, reviewing, debugging)?",
    options: [
      { value: "most", label: "Most of it (over 75%)" },
      { value: "half", label: "About half" },
      { value: "quarter", label: "About a quarter" },
      { value: "little", label: "Little (under 10%): meetings, admin, ops, planning" },
    ],
  },
  {
    id: "c2", section: "Work context", kind: "single",
    prompt: "Was last month typical for you?",
    options: [
      { value: "typical", label: "Yes, a normal month" },
      { value: "admin", label: "Heavier on admin, meetings or support" },
      { value: "away", label: "Leave, sickness or travel" },
      { value: "new", label: "New to the role, team or project" },
    ],
  },
  {
    id: "u1", section: "Credits & usage", pillar: "usage", kind: "single",
    prompt: "How often do you use GitHub Copilot?",
    options: [
      { value: "rarely", label: "Rarely", score: 0 },
      { value: "monthly", label: "A few times a month", score: 25 },
      { value: "weekly", label: "Weekly", score: 55 },
      { value: "most", label: "Most days", score: 80 },
      { value: "daily", label: "Every working day", score: 100 },
    ],
  },
  { id: "u2", section: "Credits & usage", pillar: "usage", kind: "scale", prompt: "I know my monthly credit budget and where I stand during the month." },
  {
    id: "u3", section: "Credits & usage", pillar: "usage", kind: "single",
    prompt: "When I get close to my credit budget, I…",
    options: [
      { value: "stop", label: "Stop using Copilot until next month", score: 10 },
      { value: "cheaper", label: "Switch to cheaper models or Auto", score: 75 },
      { value: "continue", label: "Keep going, the work justifies it", score: 85 },
      { value: "never", label: "I never get close", score: 60 },
      { value: "unknown", label: "I don't know my budget", score: 15 },
    ],
  },
  {
    id: "m1", section: "Model choice", pillar: "models", kind: "single",
    prompt: "How do you choose a model?",
    options: [
      { value: "same", label: "Always the same model", score: 25, hint: "Model loyalist" },
      { value: "auto", label: "Mostly Auto mode", score: 65 },
      { value: "pertask", label: "I pick per task type", score: 100, hint: "Mixed, deliberate" },
      { value: "many", label: "I try many models out of curiosity", score: 55, hint: "Model explorer" },
      { value: "unknown", label: "I don't know which model I use", score: 0 },
    ],
  },
  { id: "m2", section: "Model choice", pillar: "models", kind: "scale", prompt: "I know which model is cheaper or better for which kind of task." },
  {
    id: "a1", section: "Feature adoption", pillar: "adoption", kind: "multi", maxPoints: 12,
    prompt: "Which do you use regularly?",
    options: [
      { value: "completion", label: "Code completion", score: 1 },
      { value: "chat", label: "Chat / Ask", score: 1 },
      { value: "agent", label: "Agent mode in the IDE", score: 2 },
      { value: "review", label: "Copilot code review", score: 2 },
      { value: "cli", label: "Copilot CLI", score: 3 },
      { value: "app", label: "GitHub Copilot app", score: 3 },
      { value: "cloud", label: "Coding agent (assign an issue)", score: 3 },
      { value: "mcp", label: "MCP servers", score: 2 },
      { value: "automations", label: "Copilot Automations", score: 3 },
      { value: "agentic", label: "GitHub Agentic Workflows", score: 3 },
    ],
  },
  {
    id: "a2", section: "Feature adoption", pillar: "adoption", kind: "single",
    prompt: "My editor and the Copilot extension are on a recent version.",
    options: [
      { value: "yes", label: "Yes", score: 100 },
      { value: "unsure", label: "Not sure", score: 40 },
      { value: "no", label: "No", score: 0 },
    ],
  },
  {
    id: "f1", section: "AI fluency", pillar: "fluency", kind: "single", prompt: "Prompt engineering",
    options: STAGES(["One-line asks", "Some structure", "Clear goals, constraints, examples", "Prompt files, reusable patterns"]),
  },
  {
    id: "f2", section: "AI fluency", pillar: "fluency", kind: "single", prompt: "Context engineering",
    options: STAGES(["No added context", "Open the right file", "#file, #codebase, selections", "Curated context per task"]),
  },
  {
    id: "f3", section: "AI fluency", pillar: "fluency", kind: "single", prompt: "Agentic work",
    options: STAGES(["Not used", "Tried agent mode", "Agent mode for real tasks", "Parallel agents, delegation to cloud"]),
  },
  {
    id: "f4", section: "AI fluency", pillar: "fluency", kind: "single", prompt: "Tool usage",
    options: STAGES(["None", "Built-in tools only", "Selected MCP servers", "Tools tuned per task, unused ones off"]),
  },
  {
    id: "f5", section: "AI fluency", pillar: "fluency", kind: "single", prompt: "Customisation",
    options: STAGES(["Defaults only", "Personal instructions", "Repo instructions, model selection", "Skills, custom agents, prompt files"]),
  },
  {
    id: "f6", section: "AI fluency", pillar: "fluency", kind: "single", prompt: "Workflow integration",
    options: STAGES(["Occasional", "Weekly habit", "Daily, several modes", "Built into how I plan and ship"]),
  },
  {
    id: "f7", section: "AI fluency", gate: "fluency", kind: "single", prompt: "Do you use the AI Engineering Fluency extension?",
    options: [
      { value: "regular", label: "Yes, I check it regularly" },
      { value: "installed", label: "Installed, rarely check it" },
      { value: "no", label: "No" },
    ],
  },
  {
    id: "d1", section: "Delivery value", pillar: "delivery", kind: "single",
    prompt: "How much time does Copilot save you in a typical week?",
    options: [
      { value: "0", label: "None", score: 0 },
      { value: "lt1", label: "Under 1 hour", score: 20 },
      { value: "1-2", label: "1–2 hours", score: 45 },
      { value: "2-4", label: "2–4 hours", score: 70 },
      { value: "4-8", label: "4–8 hours", score: 90 },
      { value: "8+", label: "More than 8 hours", score: 100 },
    ],
  },
  {
    id: "d1x", section: "Delivery value", gate: "delivery", kind: "number", optional: true, when: { id: "d1", value: "8+" }, min: 8, max: 40,
    prompt: "About how many hours a week?",
  },
  {
    id: "d2", section: "Delivery value", gate: "delivery", kind: "multi", optional: true,
    prompt: "Where does the saved time go?",
    options: [
      { value: "backlog", label: "More backlog items" },
      { value: "debt", label: "Tech debt and refactoring" },
      { value: "tests", label: "Tests and quality" },
      { value: "security", label: "Security fixes" },
      { value: "learning", label: "Learning and experimenting" },
      { value: "absorbed", label: "Not sure / absorbed by other work" },
    ],
  },
  { id: "d3", section: "Delivery value", pillar: "delivery", kind: "scale", lens: "trust", prompt: "AI-assisted pull requests usually pass review without major rework." },
  { id: "d4", section: "Delivery value", pillar: "delivery", kind: "scale", reverse: true, prompt: "Waiting for PR review or approval slows down our delivery." },
  {
    id: "r1", section: "Repo readiness", pillar: "readiness", kind: "single",
    prompt: "Our main repo has Copilot instructions (copilot-instructions.md / AGENTS.md).",
    options: [
      { value: "no", label: "No", score: 0 },
      { value: "outdated", label: "Yes, but outdated", score: 35 },
      { value: "recent", label: "Yes, updated in the last 3 months", score: 80 },
      { value: "maintained", label: "Yes, updated whenever conventions change", score: 100 },
      { value: "unknown", label: "Don't know", score: 10 },
    ],
  },
  {
    id: "r2", section: "Repo readiness", pillar: "readiness", kind: "single",
    prompt: "Our team has shared skills, prompt files or custom agents.",
    options: [
      { value: "none", label: "None", score: 0 },
      { value: "unused", label: "They exist but are rarely used", score: 35 },
      { value: "some", label: "Used by some of us", score: 65 },
      { value: "most", label: "Used by most of the team", score: 100 },
      { value: "unknown", label: "Don't know", score: 10 },
    ],
  },
  { id: "r3", section: "Repo readiness", pillar: "readiness", kind: "scale", prompt: "Copilot follows our current conventions and tooling." },
  { id: "e1", section: "Experience", pillar: "experience", kind: "stars", prompt: "Overall, how much value does Copilot add to your work?" },
  { id: "e2", section: "Experience", pillar: "experience", kind: "scale", lens: "flow", prompt: "Copilot helps me stay in the flow." },
  { id: "x1", section: "Experience", gate: "experience", kind: "scale", lens: "confidence", prompt: "I feel confident using Copilot in my everyday work." },
  { id: "x2", section: "Experience", gate: "experience", kind: "scale", lens: "trust", prompt: "I trust Copilot's output enough to build on it after a normal review." },
  { id: "x3", section: "Experience", gate: "experience", kind: "scale", lens: "frustration", prompt: "Copilot often frustrates me (wrong answers, slow, gets in the way)." },
  { id: "n1", section: "Time & enablement", pillar: "enablement", kind: "scale", prompt: "I have enough time to learn and practise AI tools." },
  { id: "n2", section: "Time & enablement", pillar: "enablement", kind: "scale", prompt: "I received training that helped me use Copilot better." },
  { id: "l1", section: "Time & enablement", pillar: "enablement", kind: "scale", leadersOnly: true, prompt: "My teams have protected time to practise AI each sprint." },
  { id: "l2", section: "Time & enablement", pillar: "enablement", kind: "scale", leadersOnly: true, prompt: "Sprint reviews include AI sessions and the value they shipped." },
  { id: "l3", section: "Time & enablement", pillar: "enablement", kind: "scale", leadersOnly: true, prompt: "I can explain the value of Copilot spend in my area to management." },
  { id: "l4", section: "Time & enablement", pillar: "enablement", kind: "scale", leadersOnly: true, mindset: true, prompt: "I judge AI value by team outcomes over time, not by individual usage numbers." },
  { id: "l5", section: "Time & enablement", pillar: "enablement", kind: "scale", leadersOnly: true, mindset: true, prompt: "I give my team time to learn, even if usage dips while they do." },
  {
    id: "needs", section: "Time & enablement", kind: "multi", optional: true,
    prompt: "What would help most?",
    options: [
      { value: "models", label: "Training on choosing models" },
      { value: "agent", label: "Agent mode / CLI / coding agent workshop" },
      { value: "instructions", label: "Writing instructions and skills" },
      { value: "time", label: "Protected time to practise" },
      { value: "champion", label: "Pairing with an AI champion" },
      { value: "budget", label: "Clearer budget rules" },
      { value: "reviews", label: "Faster PR reviews" },
      { value: "setup", label: "Better tool setup and access" },
    ],
  },
  {
    id: "goals", section: "Your growth", kind: "multi", optional: true, maxPick: 2,
    prompt: "What do you want to get better at? Pick up to 2.",
    options: [
      { value: "agents", label: "Use agents for real work" },
      { value: "credits", label: "Spend credits smarter" },
      { value: "repo", label: "Better suggestions in my repo" },
      { value: "customise", label: "Customise Copilot (instructions, skills, agents)" },
      { value: "ship", label: "Ship faster through review" },
      { value: "automate", label: "Automate repetitive work" },
    ],
  },
  {
    id: "ptime", section: "Your growth", kind: "single", optional: true,
    prompt: "How much time can you give to practise per week?",
    options: [
      { value: "30", label: "About 30 minutes" },
      { value: "60", label: "About 1 hour" },
      { value: "120", label: "2 hours or more" },
    ],
  },
  { id: "win", section: "Your words", kind: "text", optional: true, prompt: "Biggest win with Copilot recently" },
  { id: "pain", section: "Your words", kind: "text", optional: true, prompt: "Biggest frustration" },
];

export type Answers = Record<string, string | string[]>;

/** What a note explains (ADR-0018). Shown next to those numbers. */
export type NoteAbout = "self-assessment" | "fluency" | "usage";
export const NOTE_ABOUT: { value: NoteAbout; label: string }[] = [
  { value: "self-assessment", label: "About my self-assessment" },
  { value: "fluency", label: "About my AI Fluency files" },
  { value: "usage", label: "About my usage data" },
];
export const NOTE_MAX = 500;
export interface ContextNote { about: NoteAbout; text: string }

export type TipMark = "done" | "skip";

/** The Circle as the member saw it when they saved their profile file (ADR-0010). */
export interface CircleSnapshot { name: string; visibility: Visibility; minTeam: Floor }

export interface Response {
  id: string;
  submittedAt: string;
  name: string;
  handle?: string;
  /** Optional work email the developer typed, for tools that name people by email (ADR-0045). Trimmed, lowercase. */
  email?: string;
  /** One AI Fluency export per machine (ADR-0005). See `fluencyOf` for the combined view. */
  fluency?: FluencySummary[];
  /** The developer's own notes where they think the data is wrong (ADR-0018). */
  notes?: ContextNote[];
  /** "Done" and "Not for me" (`skip`) ticks on Your tips on `/me` (ADR-0022, ADR-0058). Never saved in a team pack. */
  tipMarks?: Record<string, TipMark>;
  /** The developer's own results on "Where am I with AI?", one per day (B1). For their own view only: never in a team pack. */
  checks?: SelfCheck[];
  /** A private phase goal for the next 28 days, set on "Where am I with AI?" (D-10). For their own view only: never in a team pack. */
  phaseGoal?: PhaseGoal;
  /**
   * The latest result shared with the lead, only when the person ticked it while saving this file (B3c, spec section 7).
   * Travels in the team pack the lead keeps; never in a copy sent on.
   */
  sharedResult?: SharedResult;
  /** The Circle and view the member saw when they saved the file. */
  sharedWith?: CircleSnapshot;
  /** Question bank version the answers were given against (ADR-0016). Missing means 1. */
  bank?: number;
  role: Role;
  department: string;
  team: string;
  seniority: string;
  environment: string;
  answers: Answers;
}

// ---------- Sections on/off and team size ----------
export type SectionKey = PillarId | "metrics";
export interface HubSettings {
  /** The Circle's name (ADR-0008). Empty when no Circle is set up. */
  circleName: string;
  /** The lead's own team, as members should type it. The invite fills it in for them. Empty = not set. */
  circleTeam: string;
  /** What the lead sees, chosen openly when the Circle is set up (ADR-0010). */
  visibility: Visibility;
  enabled: Record<SectionKey, boolean>;
  /** One-time "Before you read this board" scenarios for leaders. */
  leaderCheck: boolean;
  /** Two leader mindset statements in the self-assessment. */
  mindsetQuestions: boolean;
  /** Smallest group shown for the lead's own team (ADR-0032). 1 = every team, even a team of one. */
  minTeam: Floor;
  /** Smallest group shown in views across several teams (ADR-0032). */
  minDepartment: Floor;
  /** A handle ending to strip before matching, for example an EMU `_acme` (ADR-0021). Empty = none. */
  handleSuffix: string;
  /** The lead's GitHub handle (ADR-0033). Empty = not set. */
  lead: string;
  /** The lead's direct reports, up to 50, each by GitHub handle, work email or both (ADR-0033, ADR-0045). Never in the invite link, never saved in the browser. */
  members: Member[];
  /** Whether the lead's own profile counts in the team averages (ADR-0033). */
  countLead: boolean;
  /** Costs per team, typed on `/value`: the inputs and every number that uses them. Off = no money on the page. */
  costs: boolean;
}
export const SECTION_TOGGLES: { key: SectionKey; label: string }[] = [
  ...PILLARS.map((p) => ({ key: p.id as SectionKey, label: p.label })),
  { key: "metrics", label: "Usage metrics (NDJSON)" },
];
export const DEFAULT_SETTINGS: HubSettings = {
  circleName: "",
  circleTeam: "",
  visibility: "team",
  enabled: { usage: true, models: true, adoption: true, fluency: true, delivery: true, readiness: true, experience: true, enablement: true, metrics: true },
  leaderCheck: true,
  mindsetQuestions: true,
  minTeam: DEFAULT_TEAM_FLOOR,
  minDepartment: DEFAULT_DEPARTMENT_FLOOR,
  handleSuffix: "",
  lead: "",
  members: [],
  countLead: true,
  costs: false,
};
export function normalizeSettings(x: unknown): HubSettings {
  // `boardName` is the pre-Circle name, still read from older team packs.
  const o = (x && typeof x === "object" ? x : {}) as Partial<HubSettings> & { boardName?: unknown };
  const enabled = { ...DEFAULT_SETTINGS.enabled };
  if (o.enabled && typeof o.enabled === "object") {
    for (const k of Object.keys(enabled) as SectionKey[]) {
      const v = (o.enabled as Record<string, unknown>)[k];
      if (typeof v === "boolean") enabled[k] = v;
    }
  }
  if (!PILLARS.some((p) => enabled[p.id])) enabled.usage = true;
  return {
    circleName: cleanCircleName(o.circleName ?? o.boardName),
    circleTeam: cleanCircleName(o.circleTeam),
    visibility: isVisibility(o.visibility) ? o.visibility : DEFAULT_SETTINGS.visibility,
    enabled,
    leaderCheck: typeof o.leaderCheck === "boolean" ? o.leaderCheck : true,
    mindsetQuestions: typeof o.mindsetQuestions === "boolean" ? o.mindsetQuestions : true,
    minTeam: isFloor(o.minTeam) ? o.minTeam : DEFAULT_SETTINGS.minTeam,
    minDepartment: isFloor(o.minDepartment) ? o.minDepartment : DEFAULT_SETTINGS.minDepartment,
    handleSuffix: cleanSuffix(o.handleSuffix),
    lead: cleanHandle(o.lead),
    members: cleanMembers(o.members),
    countLead: typeof o.countLead === "boolean" ? o.countLead : true,
    costs: typeof o.costs === "boolean" ? o.costs : false,
  };
}
export function enabledPillars(s: HubSettings): PillarId[] {
  return PILLARS.filter((p) => s.enabled[p.id]).map((p) => p.id);
}

/** True when the person reports little hands-on engineering or an atypical month. Context, never a score. */
export function lowContext(r: Response): boolean {
  const c1 = r.answers.c1, c2 = r.answers.c2;
  return c1 === "quarter" || c1 === "little" || c2 === "admin" || c2 === "away" || c2 === "new";
}
export function contextKnown(r: Response): boolean {
  return !!r.answers.c1 || !!r.answers.c2;
}


export function questionsFor(role: string, pillars: PillarId[] = PILLARS.map((p) => p.id), mindset = true): Question[] {
  const leader = audienceOf(role) !== "dev";
  return QUESTIONS.filter((q) => {
    if (q.leadersOnly && !leader) return false;
    if (q.mindset && !mindset) return false;
    const owner = q.pillar ?? q.gate;
    return !owner || pillars.includes(owner);
  });
}

/** True when a question with a `when` condition should be shown for these answers. */
export function shownFor(q: Question, answers: Answers): boolean {
  return !q.when || answers[q.when.id] === q.when.value;
}

/** Answers as saved: conditional answers whose condition no longer holds are dropped, numbers outside their range too. */
export function cleanAnswers(answers: Answers): Answers {
  const out: Answers = {};
  for (const [k, v] of Object.entries(answers)) {
    const q = QUESTIONS.find((x) => x.id === k);
    if (q && !shownFor(q, answers)) continue;
    if (q?.kind === "number") {
      const n = Number(v);
      if (typeof v !== "string" || v.trim() === "" || !Number.isFinite(n) || (q.min !== undefined && n < q.min) || (q.max !== undefined && n > q.max)) continue;
    }
    out[k] = v;
  }
  return out;
}

export function questionScore(q: Question, a: string | string[] | undefined): number | null {
  if (a === undefined || a === "" || (Array.isArray(a) && a.length === 0 && q.kind !== "multi")) return null;
  if (q.kind === "single") {
    const o = q.options?.find((x) => x.value === a);
    return o?.score ?? null;
  }
  if (q.kind === "scale" || q.kind === "stars") {
    const n = Number(a);
    if (!Number.isFinite(n) || n < 1 || n > 5) return null;
    const s = (n - 1) * 25;
    return q.reverse ? 100 - s : s;
  }
  if (q.kind === "multi" && q.maxPoints) {
    const list = Array.isArray(a) ? a : [];
    const pts = list.reduce((sum, v) => sum + (q.options?.find((o) => o.value === v)?.score ?? 0), 0);
    return Math.min(100, Math.round((pts / q.maxPoints) * 100));
  }
  return null;
}

export type PillarScores = Partial<Record<PillarId, number>>;
export function scoreResponse(r: Response, pillars: PillarId[] = PILLARS.map((p) => p.id), mindset = true): PillarScores {
  const acc: Partial<Record<PillarId, number[]>> = {};
  for (const q of questionsFor(r.role, pillars, mindset)) {
    if (!q.pillar) continue;
    const s = questionScore(q, r.answers[q.id]);
    if (s === null) continue;
    (acc[q.pillar] ??= []).push(s);
  }
  const out: PillarScores = {};
  for (const p of PILLARS) {
    const list = acc[p.id];
    if (list && list.length) out[p.id] = Math.round(list.reduce((a, b) => a + b, 0) / list.length);
  }
  return out;
}

export function overall(scores: PillarScores): number | null {
  const vals = Object.values(scores).filter((v): v is number => typeof v === "number");
  return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
}

export function averageScores(list: PillarScores[]): PillarScores {
  // Pillars missing from every score set stay undefined, so switched-off pillars drop out.
  const out: PillarScores = {};
  for (const p of PILLARS) {
    const vals = list.map((s) => s[p.id]).filter((v): v is number => typeof v === "number");
    if (vals.length) out[p.id] = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  }
  return out;
}

export type Level = "Needs support" | "Developing" | "Good" | "Great";
export function levelOf(score: number): Level {
  if (score < 40) return "Needs support";
  if (score < 60) return "Developing";
  if (score < 80) return "Good";
  return "Great";
}
export const LEVEL_TONE: Record<Level, { cell: string; dot: string }> = {
  "Needs support": { cell: "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-100", dot: "bg-red-700" },
  Developing: { cell: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-100", dot: "bg-amber-700" },
  Good: { cell: "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-100", dot: "bg-sky-700" },
  Great: { cell: "bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-100", dot: "bg-green-700" },
};

// Maturity path used in the profile view.
export const PATH: { id: string; label: string; features: string[] }[] = [
  { id: "complete", label: "Completion", features: ["completion"] },
  { id: "chat", label: "Chat", features: ["chat"] },
  { id: "agent", label: "Agent mode", features: ["agent", "review"] },
  { id: "cli", label: "CLI / Copilot app", features: ["cli", "app"] },
  { id: "cloud", label: "Coding agent", features: ["cloud"] },
];

type TipSet = { low: Record<Audience, string>; high: string };
export const PILLAR_TIPS: Record<PillarId, TipSet> = {
  usage: {
    low: {
      dev: "Use Copilot daily for small tasks first (tests, docs, refactors) and check your credit use in the User Level Metrics Viewer once a week.",
      lead: "Review your team's credit spread in the Metrics Viewer monthly. Talk to people who stop mid-month or never start; it is usually budget fear or missing setup.",
      exec: "Make budget rules explicit per unit. Users who stop mid-month to save credits lose value; set budgets that match the ambition of the work.",
    },
    high: "Healthy usage. Share your workflow with a colleague who is still a light user.",
  },
  models: {
    low: {
      dev: "Learn which model fits which task: Auto for everyday work, a reasoning model for design and debugging, a fast model for simple edits. Compare cost per session in the AI Engineering Fluency extension.",
      lead: "Run a 30-minute model-choice session and share a model-per-task cheat sheet with the team.",
      exec: "Fund a short org-wide model-choice guide. It reduces spend without reducing output.",
    },
    high: "Deliberate model choice. Write down your model-per-task rules so others can reuse them.",
  },
  adoption: {
    low: {
      dev: "Move one step up the path: completion → chat → agent mode → CLI / Copilot app → coding agent. Pick one real backlog item this sprint and try the next step.",
      lead: "Plan a hands-on agent mode and coding agent workshop on a real repo. Check the Metrics Viewer for users who only use completion.",
      exec: "Invest in hands-on workshops, not slides. Most of the value sits beyond code completion.",
    },
    high: "Broad adoption. Try delegating a well-scoped issue to the coding agent if you have not yet.",
  },
  fluency: {
    low: {
      dev: "Install the AI Engineering Fluency extension and follow its coaching tips. Start with your weakest category.",
      lead: "Ask the team to share their fluency stages (opt-in) and pair Strategists with Explorers.",
      exec: "Set up an AI champions network. Fluency grows fastest through peers.",
    },
    high: "Strong fluency. Consider becoming an AI champion for your team.",
  },
  delivery: {
    low: {
      dev: "Break work into smaller, agent-friendly tasks and show 1–2 Copilot sessions in sprint review: what it cost and what it shipped.",
      lead: "Track PR cycle time and wait for review in DevEx Metrics. If reviews are the bottleneck, spread review load and use Copilot code review as a first pass.",
      exec: "Measure value as reliable fast shipping: cycle time going down without more production bugs. Ask for trends, not single numbers.",
    },
    high: "Clear delivery value. Bring a session example to the next sprint review.",
  },
  readiness: {
    low: {
      dev: "Update the repo's Copilot instructions: ask the agent to compare the file with all changes since its last update and propose what to codify.",
      lead: "Add 'instructions and skills up to date' to the definition of done. Review files with no update in 90+ days monthly.",
      exec: "Fund a repo-readiness sprint for key repos: instructions, AGENTS.md and shared skills.",
    },
    high: "Repo is AI-ready. Check that shared skills are actually used and still in sync.",
  },
  experience: {
    low: {
      dev: "Write down what frustrates you and raise it with your lead or the SDL team. Most issues are setup or context problems that can be fixed.",
      lead: "Collect frustrations in retros. Outdated instructions and missing context are the usual causes of 'Copilot doesn't get me'.",
      exec: "Low satisfaction is an early warning for low value. Fix setup and context before expanding licences.",
    },
    high: "Positive experience. Share what works in the community channel.",
  },
  enablement: {
    low: {
      dev: "Ask your lead for protected practice time (for example 2 hours per sprint) and join the next enablement session.",
      lead: "Protect practice time each sprint and add an AI session demo slot to sprint reviews.",
      exec: "Budget time, not just licences. Protected practice time per sprint is the cheapest investment with the biggest effect.",
    },
    high: "Good enablement. Keep the practice time protected when deadlines get tight.",
  },
};

export function answerTips(r: Response, pillars: PillarId[] = PILLARS.map((p) => p.id)): string[] {
  const a = { ...r.answers };
  for (const q of QUESTIONS) {
    const owner = q.pillar ?? q.gate;
    if (owner && !pillars.includes(owner)) delete a[q.id];
  }
  const tips: string[] = [];
  if (a.m1 === "same") tips.push("Model loyalist: you use one model for everything. Try Auto or a cheaper model for routine tasks.");
  if (a.m1 === "many") tips.push("Model explorer: note which model works best per task so experiments stop costing credits.");
  if (a.u3 === "stop") tips.push("You stop when close to budget. If the work is valuable, talk to your lead; stopping mid-month loses value.");
  if (a.u3 === "unknown" || Number(a.u2) <= 2) tips.push("Check your credit use and budget in the GitHub Copilot User Level Metrics Viewer.");
  if (a.a2 === "no" || a.a2 === "unsure") tips.push("Update your editor and the Copilot extension. Old versions miss features and models.");
  if (a.f7 === "no") tips.push("Run the AI Engineering Fluency command (shown next to the file upload) or install its VS Code extension to see your fluency stages, usage and coaching tips.");
  if (a.r1 === "no" || a.r1 === "outdated") tips.push("Your repo instructions are missing or outdated, the most common reason for poor suggestions.");
  if (a.r2 === "unused") tips.push("Shared skills exist but are rarely used. Demo them in a team session or remove the ones nobody needs.");
  if (Number(a.d4) >= 4) tips.push("PR reviews slow you down. Raise it with your lead and check wait for review in DevEx Metrics.");
  return tips;
}

// ---------- CSV / JSON exchange ----------
export const PROFILE_COLUMNS = ["id", "submittedAt", "name", "handle", "role", "department", "team", "seniority", "environment", "bank"] as const;

export function toRow(r: Response): Record<string, string> {
  const row: Record<string, string> = {
    id: r.id, submittedAt: r.submittedAt, name: r.name, handle: r.handle ?? "", role: r.role,
    department: r.department, team: r.team, seniority: r.seniority, environment: r.environment, bank: r.bank === undefined ? "" : String(r.bank),
  };
  for (const q of QUESTIONS) {
    const v = r.answers[q.id];
    row[q.id] = Array.isArray(v) ? v.join("; ") : v ?? "";
  }
  const s = scoreResponse(r);
  for (const p of PILLARS) row[`score_${p.id}`] = s[p.id] === undefined ? "" : String(s[p.id]);
  return row;
}

/** One CSV row as a profile. Not checked here: `parseResponse` (src/data/schemas.ts) checks role and team. */
export function fromRow(row: Record<string, unknown>, fallbackId: string): Response {
  const str = (k: string) => (row[k] === undefined || row[k] === null ? "" : String(row[k]).trim());
  const role = str("role") as Role;
  const answers: Answers = {};
  for (const q of QUESTIONS) {
    const raw = str(q.id);
    if (!raw) continue;
    answers[q.id] = q.kind === "multi" ? raw.split(";").map((x) => x.trim()).filter(Boolean) : raw;
  }
  return {
    // A CSV export holds a `code` for each person instead of id and handle (ADR-0045, B3b): it stands in for both.
    id: str("id") || str("code") || fallbackId,
    submittedAt: str("submittedAt") || new Date().toISOString(),
    name: str("name"), handle: str("handle") || str("code") || undefined, role, department: str("department") || "Unassigned", team: str("team"),
    seniority: str("seniority"), environment: str("environment"), answers,
    // Question bank version (ADR-0016); the schema drops anything that isn't a whole number.
    ...(/^\d{1,2}$/.test(str("bank")) ? { bank: Number(str("bank")) } : {}),
  };
}

// ---------- Sample responses ----------
type Seed = [string, Role, string, string, string, string, string, Answers];
const HANDLES = ["dev-tomas-sample", "dev-lucie-sample", "dev-marek-sample", "dev-anna-sample", "dev-jonas-sample", "dev-eva-sample", "dev-pieter-sample", "dev-sofie-sample", "dev-ondrej-sample", "dev-katerina-sample", "dev-daan-sample", "dev-hana-sample", "dev-radek-sample", "dev-lotte-sample", "dev-jan-sample", "dev-petra-sample", "dev-bram-sample", "dev-tereza-sample", "dev-wout-sample", "dev-pieter-h-sample"];
const seeds: Seed[] = [
  ["Tomáš Brož", "Developer", "Commerce", "Customer Portal", "Senior", "VS Code", "2026-11-18",
    { u1: "daily", u2: "4", u3: "cheaper", m1: "pertask", m2: "4", a1: ["completion", "chat", "agent", "review", "cli", "cloud"], a2: "yes", f1: "collaborator", f2: "strategist", f3: "collaborator", f4: "collaborator", f5: "collaborator", f6: "strategist", f7: "regular", d1: "4-8", d2: ["backlog", "tests"], d3: "4", d4: "2", r1: "recent", r2: "some", r3: "4", e1: "5", e2: "4", n1: "3", n2: "4", needs: ["instructions"], win: "Agent mode migrated our telemetry parser to the new schema in an afternoon.", pain: "" }],
  ["Lucie Veselá", "Developer", "Commerce", "Customer Portal", "Junior", "VS Code", "2026-11-19",
    { u1: "daily", u2: "2", u3: "stop", m1: "same", m2: "2", a1: ["completion", "chat", "agent"], a2: "yes", f1: "explorer", f2: "explorer", f3: "collaborator", f4: "explorer", f5: "explorer", f6: "collaborator", f7: "no", d1: "2-4", d2: ["backlog"], d3: "3", d4: "5", r1: "recent", r2: "some", r3: "3", e1: "4", e2: "4", n1: "2", n2: "2", needs: ["reviews", "models", "budget"], win: "", pain: "My PRs wait days for a senior review." }],
  ["Marek Holub", "Tech lead", "Commerce", "Customer Portal", "Principal", "JetBrains", "2026-11-20",
    { u1: "weekly", u2: "4", u3: "never", m1: "auto", m2: "3", a1: ["completion", "chat", "review"], a2: "unsure", f1: "explorer", f2: "collaborator", f3: "explorer", f4: "explorer", f5: "collaborator", f6: "explorer", f7: "no", d1: "1-2", d2: ["debt"], d3: "3", d4: "4", r1: "recent", r2: "some", r3: "4", e1: "3", e2: "3", n1: "2", n2: "3", l1: "2", l2: "1", l3: "3", needs: ["time", "agent"], win: "", pain: "Hard to find time to review the volume of AI pull requests." }],
  ["Anna Krejčí", "Developer", "Operations", "Fleet Insights", "Medior", "Visual Studio", "2026-11-21",
    { u1: "weekly", u2: "3", u3: "never", m1: "auto", m2: "2", a1: ["completion", "chat"], a2: "no", f1: "explorer", f2: "skeptic", f3: "skeptic", f4: "skeptic", f5: "skeptic", f6: "explorer", f7: "no", d1: "lt1", d2: ["absorbed"], d3: "3", d4: "3", r1: "no", r2: "none", r3: "2", e1: "3", e2: "3", n1: "2", n2: "1", needs: ["agent", "setup", "time"], win: "", pain: "Suggestions use our old project structure." }],
  ["Jonas Peeters", "Developer", "Operations", "Fleet Insights", "Senior", "VS Code", "2026-11-21",
    { u1: "most", u2: "3", u3: "continue", m1: "many", m2: "3", a1: ["completion", "chat", "agent", "mcp"], a2: "yes", f1: "collaborator", f2: "explorer", f3: "collaborator", f4: "collaborator", f5: "explorer", f6: "collaborator", f7: "installed", d1: "2-4", d2: ["tests", "learning"], d3: "3", d4: "3", r1: "outdated", r2: "unused", r3: "2", e1: "4", e2: "4", n1: "3", n2: "2", needs: ["instructions", "models"], win: "Generated integration tests for the alarm service.", pain: "Instructions file still references the old Python tooling." }],
  ["Eva Dvořáková", "Engineering manager", "Operations", "Fleet Insights", "Senior", "VS Code", "2026-11-24",
    { u1: "monthly", u2: "4", u3: "never", m1: "auto", m2: "2", a1: ["chat"], a2: "yes", f1: "explorer", f2: "explorer", f3: "skeptic", f4: "skeptic", f5: "skeptic", f6: "explorer", f7: "no", d1: "lt1", d3: "3", d4: "3", r1: "outdated", r2: "none", r3: "2", e1: "3", e2: "3", n1: "2", n2: "2", l1: "1", l2: "1", l3: "2", needs: ["time", "champion", "instructions"], win: "", pain: "I can't show management what the spend delivers." }],
  ["Pieter Janssens", "Developer", "Devices", "Tools Connectivity", "Medior", "VS Code", "2026-11-25",
    { u1: "daily", u2: "4", u3: "cheaper", m1: "pertask", m2: "4", a1: ["completion", "chat", "agent", "review", "app", "cloud", "mcp"], a2: "yes", f1: "strategist", f2: "collaborator", f3: "strategist", f4: "collaborator", f5: "strategist", f6: "strategist", f7: "regular", d1: "8+", d2: ["backlog", "debt", "security"], d3: "4", d4: "2", r1: "maintained", r2: "most", r3: "5", e1: "5", e2: "5", n1: "4", n2: "4", needs: [], win: "Coding agent closes our small connectivity bugs overnight.", pain: "" }],
  ["Sofie Claes", "Developer", "Devices", "Tools Connectivity", "Junior", "JetBrains", "2026-11-25",
    { u1: "most", u2: "3", u3: "never", m1: "auto", m2: "3", a1: ["completion", "chat", "agent"], a2: "unsure", f1: "explorer", f2: "collaborator", f3: "explorer", f4: "explorer", f5: "collaborator", f6: "collaborator", f7: "installed", d1: "2-4", d2: ["learning"], d3: "4", d4: "2", r1: "maintained", r2: "most", r3: "4", e1: "4", e2: "4", n1: "4", n2: "3", needs: ["agent"], win: "", pain: "" }],
  ["Ondřej Říha", "Tech lead", "Devices", "Tools Connectivity", "Principal", "Copilot CLI / Copilot app", "2026-11-26",
    { u1: "daily", u2: "5", u3: "continue", m1: "pertask", m2: "5", a1: ["completion", "chat", "agent", "review", "cli", "app", "cloud", "mcp"], a2: "yes", f1: "strategist", f2: "strategist", f3: "strategist", f4: "collaborator", f5: "strategist", f6: "strategist", f7: "regular", d1: "8+", d2: ["debt", "tests"], d3: "4", d4: "2", r1: "maintained", r2: "most", r3: "5", e1: "5", e2: "4", n1: "4", n2: "4", l1: "4", l2: "4", l3: "4", needs: [], win: "Every sprint review shows two agent sessions and their cost.", pain: "" }],
  ["Kateřina Malá", "Developer", "Platform", "Cloud Automation", "Medior", "VS Code", "2026-11-27",
    { u1: "most", u2: "4", u3: "cheaper", m1: "many", m2: "3", a1: ["completion", "chat", "agent", "cli"], a2: "yes", f1: "collaborator", f2: "collaborator", f3: "collaborator", f4: "explorer", f5: "explorer", f6: "collaborator", f7: "installed", d1: "2-4", d2: ["backlog", "tests"], d3: "3", d4: "4", r1: "outdated", r2: "unused", r3: "3", e1: "4", e2: "3", n1: "2", n2: "3", needs: ["instructions", "reviews"], win: "Terraform module refactor done with the CLI agent.", pain: "Shared skills are out of sync with the repo." }],
  ["Daan Wouters", "Developer", "Platform", "Cloud Automation", "Senior", "VS Code", "2026-11-28",
    { u1: "weekly", u2: "1", u3: "unknown", m1: "same", m2: "2", a1: ["completion", "chat", "agent"], a2: "yes", f1: "explorer", f2: "explorer", f3: "explorer", f4: "explorer", f5: "explorer", f6: "explorer", f7: "no", d1: "1-2", d2: ["absorbed"], d3: "2", d4: "4", r1: "outdated", r2: "unused", r3: "2", e1: "3", e2: "3", n1: "1", n2: "2", needs: ["time", "models", "budget"], win: "", pain: "Sessions lose track after a few hours." }],
  ["Hana Kovářová", "Engineering VP / Director", "Platform", "Cloud Automation", "Principal", "Other", "2026-12-01",
    { u1: "monthly", u2: "3", u3: "never", m1: "auto", m2: "2", a1: ["chat"], a2: "yes", f1: "explorer", f2: "explorer", f3: "explorer", f4: "skeptic", f5: "skeptic", f6: "explorer", f7: "no", d1: "lt1", d3: "3", d4: "3", r1: "unknown", r2: "unknown", r3: "3", e1: "4", e2: "3", n1: "2", n2: "2", l1: "2", l2: "2", l3: "2", needs: ["champion", "time"], win: "", pain: "Value story for the spend is still anecdotal." }],
  ["Radek Novák", "Developer", "Commerce", "Customer Portal", "Medior", "VS Code", "2026-12-02",
    { u1: "most", u2: "3", u3: "cheaper", m1: "auto", m2: "3", a1: ["completion", "chat", "agent", "review"], a2: "yes", f1: "collaborator", f2: "explorer", f3: "collaborator", f4: "explorer", f5: "explorer", f6: "collaborator", f7: "installed", d1: "2-4", d2: ["backlog"], d3: "4", d4: "4", r1: "recent", r2: "some", r3: "4", e1: "4", e2: "4", n1: "3", n2: "3", needs: ["reviews", "agent"], win: "Copilot code review catches most style issues before a human looks.", pain: "" }],
  ["Lotte Maes", "Developer", "Operations", "Fleet Insights", "Junior", "VS Code", "2026-12-02",
    { u1: "weekly", u2: "2", u3: "unknown", m1: "same", m2: "1", a1: ["completion", "chat"], a2: "unsure", f1: "explorer", f2: "skeptic", f3: "explorer", f4: "skeptic", f5: "skeptic", f6: "explorer", f7: "no", d1: "1-2", d2: ["learning"], d3: "2", d4: "3", r1: "outdated", r2: "none", r3: "2", e1: "3", e2: "3", n1: "1", n2: "1", needs: ["agent", "models", "time"], win: "", pain: "I don't know where to start beyond chat." }],
  ["Jan Svoboda", "Developer", "Platform", "Cloud Automation", "Senior", "VS Code", "2026-12-03",
    { u1: "daily", u2: "4", u3: "continue", m1: "pertask", m2: "4", a1: ["completion", "chat", "agent", "cli", "cloud", "mcp"], a2: "yes", f1: "collaborator", f2: "collaborator", f3: "strategist", f4: "collaborator", f5: "collaborator", f6: "collaborator", f7: "regular", d1: "4-8", d2: ["debt", "security"], d3: "4", d4: "3", r1: "outdated", r2: "unused", r3: "3", e1: "5", e2: "4", n1: "2", n2: "3", needs: ["instructions", "time"], win: "Coding agent fixed pipeline lint findings across 14 repos.", pain: "" }],
  ["Petra Šimková", "Developer", "Platform", "Data Platform", "Senior", "JetBrains", "2026-12-04",
    { u1: "weekly", u2: "3", u3: "never", m1: "auto", m2: "3", a1: ["completion", "chat"], a2: "yes", f1: "explorer", f2: "explorer", f3: "explorer", f4: "explorer", f5: "explorer", f6: "explorer", f7: "no", d1: "1-2", d2: ["tests"], d3: "3", d4: "3", r1: "no", r2: "none", r3: "3", e1: "3", e2: "3", n1: "2", n2: "2", needs: ["agent"], win: "", pain: "" }],
  // Four more people (ADR-0044): three teams reach 5 and show on their own; Tools Connectivity (3) and Data Platform (2) are combined.
  ["Bram Verbeke", "Developer", "Commerce", "Customer Portal", "Medior", "VS Code", "2026-12-04",
    { u1: "daily", u2: "4", u3: "continue", m1: "pertask", m2: "4", a1: ["completion", "chat", "agent", "review"], a2: "yes", f1: "collaborator", f2: "collaborator", f3: "collaborator", f4: "explorer", f5: "collaborator", f6: "collaborator", f7: "installed", d1: "4-8", d2: ["backlog", "tests"], d3: "4", d4: "3", r1: "recent", r2: "some", r3: "4", e1: "4", e2: "4", n1: "3", n2: "3", needs: ["instructions"], win: "Agent mode wrote the checkout tests I kept putting off.", pain: "" }],
  ["Tereza Dušková", "Developer", "Operations", "Fleet Insights", "Medior", "JetBrains", "2026-12-04",
    { u1: "most", u2: "3", u3: "unknown", m1: "auto", m2: "3", a1: ["completion", "chat", "agent"], a2: "yes", f1: "explorer", f2: "collaborator", f3: "explorer", f4: "explorer", f5: "explorer", f6: "collaborator", f7: "installed", d1: "2-4", d2: ["learning"], d3: "3", d4: "3", r1: "outdated", r2: "some", r3: "3", e1: "4", e2: "3", n1: "2", n2: "3", needs: ["time", "agent"], win: "", pain: "Suggestions in the JetBrains plugin lag behind VS Code." }],
  ["Wout De Smet", "Developer", "Platform", "Cloud Automation", "Junior", "VS Code", "2026-12-05",
    { u1: "daily", u2: "3", u3: "cheaper", m1: "same", m2: "2", a1: ["completion", "chat", "agent", "cli"], a2: "yes", f1: "explorer", f2: "explorer", f3: "collaborator", f4: "explorer", f5: "explorer", f6: "explorer", f7: "no", d1: "2-4", d2: ["learning", "backlog"], d3: "3", d4: "4", r1: "outdated", r2: "unused", r3: "3", e1: "4", e2: "3", n1: "2", n2: "2", needs: ["models", "reviews"], win: "", pain: "I can't tell which model to pick for a task." }],
  ["Pieter Hendrickx", "Developer", "Platform", "Data Platform", "Medior", "VS Code", "2026-12-05",
    { u1: "most", u2: "3", u3: "never", m1: "auto", m2: "3", a1: ["completion", "chat", "agent"], a2: "yes", f1: "explorer", f2: "collaborator", f3: "explorer", f4: "explorer", f5: "explorer", f6: "collaborator", f7: "installed", d1: "1-2", d2: ["tests"], d3: "3", d4: "3", r1: "no", r2: "none", r3: "3", e1: "4", e2: "3", n1: "2", n2: "3", needs: ["instructions"], win: "Copilot explained a legacy Spark job well enough to fix it.", pain: "" }],
];

const CONTEXT: [string, string][] = [
  ["most", "typical"], ["most", "typical"], ["quarter", "admin"], ["half", "typical"], ["most", "typical"], ["little", "admin"],
  ["most", "typical"], ["half", "new"], ["half", "typical"], ["half", "admin"], ["quarter", "admin"], ["little", "typical"],
  ["most", "typical"], ["half", "new"], ["most", "typical"], ["half", "away"],
  ["most", "typical"], ["half", "typical"], ["half", "new"], ["quarter", "admin"],
];

const GROWTH: Record<number, [string[], string]> = {
  0: [["automate", "customise"], "60"], 1: [["credits", "ship"], "30"], 3: [["agents", "repo"], "60"], 4: [["repo"], "120"],
  9: [["repo", "customise"], "60"], 10: [["credits", "agents"], "30"], 13: [["agents"], "60"], 15: [["agents"], "30"],
};
// Experience lens statements x1 (confidence), x2 (trust), x3 (frustration), question bank 2. Synthetic.
const LENS: [string, string, string][] = [
  ["5", "4", "2"], ["3", "3", "4"], ["4", "4", "2"], ["4", "3", "3"], ["2", "2", "4"], ["4", "4", "2"], ["3", "2", "5"], ["5", "4", "1"],
  ["4", "3", "2"], ["3", "3", "3"], ["2", "3", "4"], ["4", "4", "3"], ["5", "5", "1"], ["3", "2", "4"], ["4", "3", "2"], ["2", "2", "5"],
  ["4", "4", "2"], ["3", "3", "3"], ["3", "3", "4"], ["4", "3", "2"],
];
// "More questions" answers (question bank 3, ADR-0057): exp2 safe to experiment (1–5), exp3 hours a week fixing AI
// output, exp4 hours a week set aside to learn, so `/team` shows EXP-02 to EXP-04 in the demo (B5b). Synthetic.
const EXP: [string, string, string][] = [
  ["4", "2-4", "1-2"], ["4", "1-2", "lt1"], ["3", "4-8", "0"], ["2", "1-2", "0"], ["4", "2-4", "lt1"], ["3", "lt1", "0"], ["5", "4-8", "2-4"], ["3", "1-2", "lt1"],
  ["5", "8+", "1-2"], ["4", "2-4", "lt1"], ["2", "1-2", "0"], ["3", "lt1", "0"], ["4", "2-4", "0"], ["3", "1-2", "lt1"], ["5", "4-8", "1-2"], ["3", "1-2", "0"],
  ["5", "2-4", "1-2"], ["4", "1-2", "lt1"], ["4", "2-4", "0"], ["3", "1-2", "lt1"],
];
const MINDSET: Record<number, [string, string]> = { 2: ["3", "2"], 5: ["2", "2"], 8: ["5", "4"], 11: ["3", "3"] };

// The sample developer's two results on "Where am I with AI?" (DEMO_PROFILE_ID), a month apart: six quick questions
// first, then all 14, so the demo shows a first result, a sharpened one and the change. Synthetic.
const SAMPLE_CHECKS: Record<string, SelfCheck[]> = {
  "seed-2": [
    { date: "2026-10-31", answers: { af1: 1, af2: 0, af6: 1, eb1: 2, eb4: 2, eb5: 2 } },
    { date: "2026-11-28", answers: { af1: 2, af2: 1, af3: 2, af4: 1, af5: 2, af6: 2, af7: 3, af8: 3, eb1: 2, eb2: 2, eb3: 2, eb4: 3, eb5: 2, eb6: 1 } },
  ],
};

// Four of Customer Portal's five shared their latest result with their lead (B3c), so `/team` shows the counts in the
// demo. The sample developer's matches their own results above. Synthetic.
const SAMPLE_SHARED: Record<string, SharedResult> = {
  "seed-1": { date: "2026-11-27", quadrant: "agentic", stage: "Collaborator" },
  "seed-2": { date: "2026-11-28", quadrant: "foundations", stage: "Collaborator" },
  "seed-3": { date: "2026-11-26", quadrant: "agentic", stage: "Explorer" },
  "seed-17": { date: "2026-11-25", quadrant: "steps", stage: "Explorer" },
};

export const SAMPLE_RESPONSES: Response[] = seeds.map((s, i) => ({
  id: `seed-${i + 1}`,
  handle: HANDLES[i],
  name: s[0], role: s[1], department: s[2], team: s[3], seniority: s[4], environment: s[5],
  submittedAt: `${s[6]}T09:00:00.000Z`,
  bank: QUESTION_BANK_VERSION,
  ...(SAMPLE_CHECKS[`seed-${i + 1}`] ? { checks: SAMPLE_CHECKS[`seed-${i + 1}`], phaseGoal: { phase: 3 as const, set: "2026-11-28" } } : {}),
  ...(SAMPLE_SHARED[`seed-${i + 1}`] ? { sharedResult: SAMPLE_SHARED[`seed-${i + 1}`] } : {}),
  answers: { c1: CONTEXT[i][0], c2: CONTEXT[i][1], exp2: EXP[i][0], exp3: EXP[i][1], exp4: EXP[i][2], ...(LENS[i] ? { x1: LENS[i][0], x2: LENS[i][1], x3: LENS[i][2] } : {}), ...(MINDSET[i] ? { l4: MINDSET[i][0], l5: MINDSET[i][1] } : {}), ...(GROWTH[i] ? { goals: GROWTH[i][0], ptime: GROWTH[i][1] } : {}), ...s[7] },
}));

/**
 * A kind note on the developer's own profile (ADR-0003): "frustration" when Copilot often frustrates them
 * (x3: agree or more), else "time" when they lack time to practise (n1: disagree or less). A section switched off
 * for the Circle is not read (ADR-0015). Not a score, never counted, never shown to anyone else.
 */
export function wellbeingNote(answers: Record<string, unknown>, enabled: Partial<Record<SectionKey, boolean>> = {}): keyof typeof WELLBEING_NOTE | undefined {
  const n = (k: string) => (answers[k] === undefined || answers[k] === "" ? NaN : Number(answers[k]));
  if (enabled.experience !== false && n("x3") >= 4) return "frustration";
  if (enabled.enablement !== false && n("n1") >= 1 && n("n1") <= 2) return "time";
  return undefined;
}

/** The wellbeing notes (decision 97). Frustration: the first of three drafts put to Mohamed. Time: a second, for "no time to practise". */
export const WELLBEING_NOTE = {
  frustration: "It sounds like Copilot isn't making work easier right now. That's not on you. Talk it through with your lead: practice time or a better setup often helps.",
  time: "Little time to practise is common, and it's not on you. Ask your lead for protected practice time: even an hour a sprint makes a difference.",
} as const;
