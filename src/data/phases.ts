// The universal phase scale for every AI tool (ADR-0043, spec section 4).
// Phases are worked out from canonical surfaces only, per person, per tool, per 28-day window. Never averaged.
import type { Surface, ToolActivityDay } from "@/data/canonical";
import { mappingFor, type PhaseMappingSet } from "@/data/phase-mappings";

export type Phase = 0 | 1 | 2 | 3 | 4;
export const PHASES: readonly Phase[] = [0, 1, 2, 3, 4];
export const PHASE_NAMES: Record<Phase, string> = { 0: "Not engaged", 1: "Assist", 2: "Pair", 3: "Delegate", 4: "Orchestrate" };
/** What each phase means, so a phase is never a bare label (decision 141). */
export const PHASE_MEANING: Record<Phase, string> = {
  0: "Did not use the tool on 2 or more days in the 28 days.",
  1: "Uses completions or chat: AI suggests, the person writes.",
  2: "Lets an agent edit files in the editor, step by step.",
  3: "Hands work to one kind of agent: Copilot CLI, the cloud agent or code review.",
  4: "Runs several kinds of agents, or uses the Copilot app.",
};

export const WINDOW_DAYS = 28;
/** A surface counts when it was used on at least this many distinct days in the window (GitHub's rule). */
export const ENGAGED_DAYS = 2;
/**
 * What counts as Delegate, following GitHub: Copilot CLI (D-02, decision 133), the cloud agent, and code review.
 * Active and passive code review are one feature, as GitHub counts them (decision 149, ADR-0046).
 */
export const DELEGATE_SURFACES: readonly (readonly Surface[])[] = [["cli"], ["cloud_agent"], ["code_review_active", "code_review_passive"]];

/** The day `n` days before `day` (YYYY-MM-DD, UTC). An unreadable day gives "", which every real day sorts after. */
export function minusDays(day: string, n: number): string {
  const t = Date.parse(`${day}T00:00:00Z`) - n * 86_400_000;
  return Number.isNaN(t) ? "" : new Date(t).toISOString().slice(0, 10);
}

/** The days in the 28-day window that ends on `windowEnd` (that day included). */
export function inWindow<T extends Pick<ToolActivityDay, "date">>(days: readonly T[], windowEnd: string): T[] {
  const start = minusDays(windowEnd, WINDOW_DAYS);
  return days.filter((d) => d.date > start && d.date <= windowEnd);
}

/** One person's phase in one tool for the 28 days ending on `windowEnd`. `days` must be that person's days in that tool. */
export function classifyPhase(days: readonly Pick<ToolActivityDay, "date" | "surfaces">[], windowEnd: string): Phase {
  const recent = inWindow(days, windowEnd);
  // A feature is one or more surfaces; it counts on the days any of them was used.
  const engaged = (...s: Surface[]) => new Set(recent.filter((d) => d.surfaces.some((x) => s.includes(x))).map((d) => d.date)).size >= ENGAGED_DAYS;
  const delegate = DELEGATE_SURFACES.filter((f) => engaged(...f)).length;
  if (engaged("app") || delegate >= 2) return 4;
  if (delegate === 1) return 3;
  if (engaged("ide_agent")) return 2;
  if (engaged("completion") || engaged("chat")) return 1;
  return 0;
}

export interface PersonPhase {
  person_key: string;
  tool: string;
  phase: Phase;
  /** The tool's own label on the person's latest day in the window, kept to compare. */
  vendorPhase: string | null;
  /** True when the tool's label and our phase disagree under the mapping. Our phase is never changed. */
  mismatch: boolean;
  /** The mapping used to compare, for example "GitHub phases, May 2026". */
  mapping?: string;
}

export interface PhaseResult {
  windowEnd: string;
  people: PersonPhase[];
  /** People whose tool label and our phase disagree. Counted, never fixed. */
  mismatches: number;
  /** Tool labels the mapping doesn't know, with a count. */
  unknownLabels: Record<string, number>;
}

/** Every person's phase in every tool, for the 28 days ending on `windowEnd`. */
export function phasesFor(activity: readonly ToolActivityDay[], windowEnd: string, mappings?: readonly PhaseMappingSet[]): PhaseResult {
  const byPersonTool = new Map<string, ToolActivityDay[]>();
  for (const d of activity) {
    const k = `${d.tool}|${d.person_key}`;
    const g = byPersonTool.get(k);
    if (g) g.push(d); else byPersonTool.set(k, [d]);
  }
  const people: PersonPhase[] = [];
  // Labels come from file text: a Map counts `__proto__` or `constructor` like any other label (PR #47 review).
  const unknown = new Map<string, number>();
  let mismatches = 0;
  for (const days of byPersonTool.values()) {
    const { tool, person_key } = days[0];
    const recent = inWindow(days, windowEnd);
    if (!recent.length) continue;
    const phase = classifyPhase(recent, windowEnd);
    const latest = recent.reduce((a, b) => (b.date > a.date ? b : a));
    const vendorPhase = latest.vendor_phase;
    const set = mappingFor(tool, windowEnd, mappings);
    let mismatch = false;
    if (set && vendorPhase) {
      const known = set.rows.filter((r) => r.vendor_label.toLowerCase() === vendorPhase.toLowerCase());
      if (!known.length) unknown.set(vendorPhase, (unknown.get(vendorPhase) ?? 0) + 1);
      else if (!known.some((r) => r.universal_phase === phase)) { mismatch = true; mismatches += 1; }
    }
    people.push({ person_key, tool, phase, vendorPhase, mismatch, ...(set ? { mapping: set.label } : {}) });
  }
  people.sort((a, b) => a.tool.localeCompare(b.tool) || a.person_key.localeCompare(b.person_key));
  const unknownLabels = Object.create(null) as Record<string, number>;
  for (const [k, n] of unknown) unknownLabels[k] = n;
  return { windowEnd, people, mismatches, unknownLabels };
}

/** A person's overall phase: the highest in any tool, with the tool named (ADR-0043). Undefined with no phases. */
export function reach(phases: readonly Pick<PersonPhase, "phase" | "tool">[]): { phase: Phase; tool: string } | undefined {
  let best: { phase: Phase; tool: string } | undefined;
  for (const p of phases) if (!best || p.phase > best.phase) best = { phase: p.phase, tool: p.tool };
  return best;
}

/**
 * A team's single number: the median phase, labelled "median" wherever it shows. Phases are ordered categories and
 * have no mean (AT-17), so with an even count it is the lower of the two middle phases, never a value in between.
 */
export function medianPhase(phases: readonly Phase[]): Phase | undefined {
  if (!phases.length) return undefined;
  const sorted = [...phases].sort((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) / 2)];
}

/** How many people are in each phase. */
export function phaseCounts(phases: readonly Phase[]): Record<Phase, number> {
  const out: Record<Phase, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0 };
  for (const p of phases) out[p] += 1;
  return out;
}
