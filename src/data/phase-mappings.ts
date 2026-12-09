// Vendor phase labels as versioned data (ADR-0043): `tool`, `vendor_label`, `universal_phase`, `rule`, `source_url`,
// `checked_on` and `version`. A new mapping is a new set with a later `from` day; old sets stay, so history stays correct.
import data from "@/data/phase-mappings.json";

export interface PhaseMapping { vendor_label: string; universal_phase: number; rule: string }

export interface PhaseMappingSet {
  tool: string;
  version: string;
  /** Shown beside every translated label, for example "GitHub phases, May 2026" (AT-18). */
  label: string;
  /** The first day this set applies to (YYYY-MM-DD). */
  from: string;
  source_url: string;
  checked_on: string;
  rows: PhaseMapping[];
}

export const PHASE_MAPPINGS: readonly PhaseMappingSet[] = data.sets;

/** The set that applies to `tool` on `day`: the latest whose `from` is on or before it. Undefined before the first. */
export function mappingFor(tool: string, day: string, sets: readonly PhaseMappingSet[] = PHASE_MAPPINGS): PhaseMappingSet | undefined {
  return sets.filter((s) => s.tool === tool && s.from <= day).sort((a, b) => b.from.localeCompare(a.from))[0];
}

/**
 * GitHub's newest names for its phases, as its Copilot impact dashboard shows them (Mohamed, 9 Dec). Wherever a
 * GitHub phase appears on screen it uses these; the export's raw label ("No Cohort", "Phase 1") stays in the data.
 * Our five phase names don't change.
 */
const GITHUB_COHORT_NAMES: ReadonlyMap<string, string> = new Map([
  ["no cohort", "Chat-first users"],
  ["phase 1", "Phase 1 · Code-first"],
  ["phase 2", "Phase 2 · Agent-first"],
  ["phase 3", "Phase 3 · Multi-agent"],
]);

/**
 * The name to show for GitHub's raw phase label. "Chat-first users" is only for people with some Copilot use in the
 * window; someone with none gets no GitHub label (null). A label GitHub adds later is shown as it is.
 */
export function githubCohortName(raw: string | null | undefined, hasUse: boolean): string | null {
  const label = raw?.trim();
  if (!label) return null;
  const name = GITHUB_COHORT_NAMES.get(label.toLowerCase());
  if (name === "Chat-first users" && !hasUse) return null;
  return name ?? label;
}
