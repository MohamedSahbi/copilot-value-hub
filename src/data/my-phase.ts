// Your own phase per tool on "Where am I with AI?" (`/me`, step B1b, ADR-0043, spec section 4).
// Read from canonical usage days only (ADR-0042). Shown beside the self-assessment result, never merged with it.
// GitHub's own label sits beside our phase on your own page only; team views show counts, never who (D-09, decision 167).
import type { ToolActivityDay } from "@/data/canonical";
import { latestDay } from "@/data/canonical";
import { GITHUB_COPILOT } from "@/data/adapters/github-copilot";
import { emailKey, handleKey } from "@/data/matching";
import { githubCohortName } from "@/data/phase-mappings";
import { WINDOW_DAYS, inWindow, minusDays, phasesFor, reach, type Phase } from "@/data/phases";

/** Tool names people know, by slug. A slug not listed shows as it is. */
export const TOOL_NAMES: Readonly<Record<string, string>> = { [GITHUB_COPILOT]: "GitHub Copilot" };
export const toolName = (slug: string) => (Object.hasOwn(TOOL_NAMES, slug) ? TOOL_NAMES[slug] : slug);

/** The IDs that are you: your GitHub handles (with the Circle's handle ending removed) and work emails. */
export function myKeys(ids: readonly { handle?: string; email?: string }[], suffix = ""): Set<string> {
  const keys = new Set<string>();
  for (const id of ids) {
    const h = handleKey(id.handle, suffix);
    if (h) keys.add(h);
    const e = emailKey(id.email);
    if (e) keys.add(e);
  }
  return keys;
}

/** Your usage days: the rows whose person is one of your IDs. */
export function myDays(activity: readonly ToolActivityDay[], keys: ReadonlySet<string>, suffix = ""): ToolActivityDay[] {
  if (!keys.size) return [];
  return activity.filter((d) => keys.has(handleKey(d.person_key, suffix)) || keys.has(emailKey(d.person_key)));
}

export interface MyToolPhase {
  tool: string;
  phase: Phase;
  /** Your phase in the 28 days before, or null when the loaded files don't reach that far back. */
  before: Phase | null;
  /** GitHub's name for its label on your latest day ("Phase 1 · Code-first"), or null when there is none. */
  vendorLabel: string | null;
  /** The mapping version, for example "GitHub phases, May 2026" (AT-18). */
  mapping?: string;
  /** True when GitHub's label and our phase disagree under the mapping. */
  mismatch: boolean;
  /** Days in the window with any use. */
  activeDays: number;
  /** AI credits in the window, the tool's own unit (not money); null when the file gives none. */
  credits: number | null;
}

export interface MyPhases {
  /** The last day of the 28-day window. */
  windowEnd: string;
  tools: MyToolPhase[];
  /** Your overall phase: the highest in any tool, with the tool named (ADR-0043). */
  reach?: { phase: Phase; tool: string };
}

/**
 * Your rows as one person: one row per tool and day, with the uses of every ID added together, credits summed (null
 * only when no row gives any) and the tool's label from the last row read.
 */
export function asOnePerson(days: readonly ToolActivityDay[]): ToolActivityDay[] {
  const out = new Map<string, ToolActivityDay>();
  for (const d of days) {
    const k = `${d.tool}|${d.date}`;
    const cur = out.get(k);
    if (!cur) { out.set(k, { ...d, person_key: "me", surfaces: [...d.surfaces] }); continue; }
    cur.surfaces = [...new Set([...cur.surfaces, ...d.surfaces])];
    cur.credits_used = cur.credits_used === null && d.credits_used === null ? null : (cur.credits_used ?? 0) + (d.credits_used ?? 0);
    cur.vendor_phase = d.vendor_phase ?? cur.vendor_phase;
  }
  return [...out.values()];
}

/** Your phase per tool for the latest 28 days in your rows, the 28 before, credits and GitHub's label. */
export function myPhases(days: readonly ToolActivityDay[]): MyPhases | undefined {
  const windowEnd = latestDay(days);
  if (!windowEnd) return undefined;
  // One person, maybe under two IDs (handle and email, ADR-0045): their days are counted together (PR #54 review).
  const mine = asOnePerson(days);
  const now = phasesFor(mine, windowEnd);
  const before = phasesFor(mine, minusDays(windowEnd, WINDOW_DAYS));
  const tools: MyToolPhase[] = [];
  for (const p of now.people) {
    const tool = p.tool;
    const recent = inWindow(mine.filter((d) => d.tool === tool), windowEnd);
    const prev = before.people.filter((x) => x.tool === tool);
    const credits = recent.some((d) => d.credits_used !== null) ? recent.reduce((s, d) => s + (d.credits_used ?? 0), 0) : null;
    tools.push({
      tool, phase: p.phase, before: prev.length ? (Math.max(...prev.map((x) => x.phase)) as Phase) : null,
      vendorLabel: tool === GITHUB_COPILOT ? githubCohortName(p.vendorPhase, recent.some((d) => d.surfaces.length > 0)) : p.vendorPhase,
      ...(p.mapping ? { mapping: p.mapping } : {}), mismatch: p.mismatch,
      activeDays: new Set(recent.filter((d) => d.surfaces.length).map((d) => d.date)).size, credits,
    });
  }
  return { windowEnd, tools, reach: reach(tools) };
}

/** A private phase goal for the next 28 days (D-10): set on `/me`, kept in your own profile file, never in a team pack. */
export interface PhaseGoal {
  phase: Exclude<Phase, 0>;
  /** The day it was set (YYYY-MM-DD). */
  set: string;
}

/** The day a goal is for: 28 days after it was set. */
export function goalUntil(goal: PhaseGoal): string {
  return minusDays(goal.set, -WINDOW_DAYS);
}

/** One thing to try for each phase you can aim for, in plain words. */
export const GOAL_TIPS: Readonly<Record<Exclude<Phase, 0>, string>> = {
  1: "Use completions or chat on most working days for two weeks.",
  2: "Let agent mode edit files for a real change, step by step, and review every edit.",
  3: "Hand one small, well-described issue to the cloud agent or Copilot CLI, and review the PR it opens.",
  4: "Run two kinds of agents on separate tasks, for example the cloud agent on one issue and Copilot CLI on another.",
};

/**
 * The demo's sample developer's usage days (DEMO_PROFILE_ID, handle `dev-lucie-sample`), only for `/me`, never in team views:
 * Assist in the 28 days to 31 Oct 2026 (completions and chat), Pair in the 28 days to 28 Nov (agent edits on 4 days).
 * Synthetic.
 */
export const DEMO_ME_ACTIVITY: readonly ToolActivityDay[] = (() => {
  const rows: ToolActivityDay[] = [];
  const day = (end: string, back: number) => minusDays(end, back);
  for (let i = 0; i < 12; i++) rows.push({ person_key: "dev-lucie-sample", tool: GITHUB_COPILOT, date: day("2026-10-31", i * 2), surfaces: i % 2 ? ["completion"] : ["completion", "chat"], credits_used: 2, vendor_phase: "Phase 1" });
  for (let i = 0; i < 14; i++) rows.push({ person_key: "dev-lucie-sample", tool: GITHUB_COPILOT, date: day("2026-11-28", i * 2), surfaces: i < 4 ? ["completion", "chat", "ide_agent"] : ["completion"], credits_used: i < 4 ? 9 : 3, vendor_phase: "Phase 1" });
  return rows;
})();

/** GitHub's label without its own phase number ("Phase 1 · Code-first" becomes "Code-first"), so `/me`'s phase card holds one phase number: yours, on 0 to 4 (Q2, F20). */
export const withoutPhaseNumber = (label: string) => label.replace(/^Phase \d+\s*·\s*/i, "");
