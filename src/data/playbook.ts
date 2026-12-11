// Playbook cards for team leads (step B2, D-06: kept in the repo like the tips, ADR-0017). A card shows on `/team`
// only when a signal on the board is red, says why in numbers the board already shows, and gives the lead two or
// three steps. GitHub's own advice is labelled "From GitHub", written in our words, with a link.
// Usage is diagnostic, never a target (spec section 8, rule 5): no card sets a usage goal.
import type { TeamBoard } from "@/data/team-board";

/** Cards are checked against their sources at least this often, like the tips. */
export const PLAYBOOK_REVIEWED = "2026-12-09";

export type SignalId = "not-started" | "mostly-assist" | "no-delegation" | "ready-for-next" | "no-movement";

export interface PlaybookCard {
  id: string;
  signal: SignalId;
  title: string;
  /** Who wrote the advice: this project, or GitHub (in our words). */
  from: "hub" | "github";
  steps: string[];
  /** The developer tip that goes with it, by title, so the lead can point people to it in Your tips on `/me`. */
  tip?: string;
  /** A web page (`url`), or a page in this app (`to`). */
  source: { label: string; url: string } | { label: string; to: string };
  checked: string;
}

/** When a signal is red. Each threshold is a nudge to look, not a goal (decision 172). */
export const SIGNAL_RULES: Record<SignalId, string> = {
  "not-started": "1 in 5 people or more haven't used Copilot in the 28 days.",
  "mostly-assist": "Half the people using Copilot or more are at Assist (phase 1) or not engaged.",
  "no-delegation": "Nobody hands work to an agent yet (no one at Delegate or Orchestrate).",
  "ready-for-next": "Half the engaged people or more are ready for a next step.",
  "no-movement": "Since the baseline, neither the median phase nor the number of people at Pair or higher has gone up.",
};

const DRIVE_ADOPTION = { label: "GitHub Docs: Driving Copilot adoption in your company", url: "https://docs.github.com/en/copilot/tutorials/roll-out-at-scale/enable-developers/drive-adoption" };
const TEAM_AGENTIC = { label: "GitHub Docs: Driving team adoption of agentic Copilot", url: "https://docs.github.com/en/copilot/tutorials/roll-out-at-scale/enable-developers/drive-team-agentic-adoption" };
const ORG_POLICIES = { label: "GitHub Docs: Managing policies and features for Copilot in your organization", url: "https://docs.github.com/en/copilot/how-tos/administer-copilot/manage-for-organization/manage-policies" };
// Our own cards point to the KPI's research on the Reference page.
const ADO_03 = { label: "Reference: ADO-03, stale use", to: "/reference?kpi=ADO-03" };
const EXP_04 = { label: "Reference: EXP-04, protected learning time", to: "/reference?kpi=EXP-04" };

export const PLAYBOOK: PlaybookCard[] = [
  {
    id: "first-step", signal: "not-started", from: "github", title: "Help people take their first step",
    steps: [
      "Ask, without judging, what stops them: access, setup, network or not knowing where to start.",
      "Pair each person with a colleague on one small real task this week.",
      "Share one place for questions, such as a team channel, and a short list of starter prompts.",
    ],
    tip: "Do one real backlog task with agent mode",
    source: DRIVE_ADOPTION, checked: PLAYBOOK_REVIEWED,
  },
  {
    id: "pair-on-agent-edits", signal: "mostly-assist", from: "hub", title: "Try agent edits together",
    steps: [
      "In a team session, let one person drive agent mode on a real backlog item while the others watch and ask.",
      "Agree how you review an agent's changes before anyone merges them.",
      "Ask in the next retro what worked and what didn't.",
    ],
    tip: "Do one real backlog task with agent mode",
    source: TEAM_AGENTIC, checked: PLAYBOOK_REVIEWED,
  },
  {
    id: "turn-on-agents", signal: "no-delegation", from: "github", title: "Check the agents are switched on for your organisation",
    steps: [
      "Ask your Copilot admin whether Copilot CLI, the cloud agent and Copilot code review are allowed for your team.",
      "Once they are, hand one small issue with clear acceptance criteria to the cloud agent in a team session, and review its PR together.",
    ],
    tip: "Delegate a small issue to the cloud agent",
    source: ORG_POLICIES, checked: PLAYBOOK_REVIEWED,
  },
  {
    id: "show-what-changed", signal: "ready-for-next", from: "hub", title: "Show what's new every two weeks",
    steps: [
      "Ask a champion to show one new way of working for ten minutes in an existing meeting.",
      "Pick something the team hasn't used yet: Copilot CLI, the cloud agent or code review.",
      "Let people try it on their own work the same week.",
    ],
    tip: "Use Copilot CLI or the Copilot app for one terminal task",
    source: ADO_03, checked: PLAYBOOK_REVIEWED,
  },
  {
    id: "protect-learning-time", signal: "no-movement", from: "hub", title: "Protect time to learn",
    steps: [
      "Block a fixed practice slot each week, and don't expect normal speed during it.",
      "Ask what gets in the way: time, unclear tasks, or not trusting the output.",
      "Look at the board again after the next usage export.",
    ],
    tip: "Book a fixed practice slot",
    source: EXP_04, checked: PLAYBOOK_REVIEWED,
  },
];

/** The signals that are red on this board. A signal with too few people behind it, or no data, is never red. */
export function redSignals(b: TeamBoard): SignalId[] {
  const out: SignalId[] = [];
  const f = b.funnel;
  const m = b.movement;
  if (f?.ok && f.members > 0 && f.notStarted / f.members >= 0.2) out.push("not-started");
  if (m?.people.ok) {
    const low = m.rows.filter((r) => r.phase <= 1).reduce((s, r) => s + r.now, 0);
    if (low / m.people.n >= 0.5) out.push("mostly-assist");
    if (m.rows.filter((r) => r.phase >= 3).every((r) => r.now === 0)) out.push("no-delegation");
    const medianUp = m.median !== null && m.baseline?.median != null && m.median > m.baseline.median;
    if (m.baseline && m.pairUp.baseline !== null && m.baseline.end < m.windowStart && m.pairUp.now <= m.pairUp.baseline && !medianUp) out.push("no-movement");
  }
  if (b.ready?.ok && b.ready.engaged > 0 && b.ready.ready / b.ready.engaged >= 0.5) out.push("ready-for-next");
  return out;
}

/** The cards for the red signals, in the order the board shows them. */
export function cardsFor(signals: readonly SignalId[]): PlaybookCard[] {
  return PLAYBOOK.filter((c) => signals.includes(c.signal));
}
