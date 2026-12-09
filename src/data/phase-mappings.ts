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
