// What a lead sees from "Where am I with AI?" on `/team` (B3c, spec section 7, ADR-0010): counts per result and per
// Fluency stage, only from people who ticked "Share my latest result with my lead", never names, never answers.
import type { Response } from "@/data/assessment";
import type { TeamUnit } from "@/data/floors";
import { QUADRANTS, STAGE_NAMES, type QuadrantId } from "@/data/self-check";
import { latestPerPerson } from "@/data/value-chain";

/** Counts show from this many people who shared, even when the Circle shows smaller teams: one answer is never singled out. */
export const MIN_SHARED = 3;
const ORDER: QuadrantId[] = ["lead", "agentic", "foundations", "steps"];

export interface SharedResults {
  /** People in the row with a profile, each once. */
  members: number;
  /** Of them, people whose latest profile shares a result. */
  shared: number;
  /** The fewest who must share before counts show. */
  needed: number;
  /** Counts per result in a fixed order, never sorted by size. Empty until `needed` people shared. */
  results: { id: QuadrantId; name: string; n: number }[];
  /** Counts per Fluency stage, highest stage first. Empty until `needed` people shared. */
  stages: { name: string; n: number }[];
}

/** Counts for one row of `/team`: each person's latest profile in the row's teams counts once (ADR-0044 floor). */
export function sharedResults(records: readonly Response[], unit: Pick<TeamUnit, "teams">, floor: number): SharedResults {
  const teams = new Set(unit.teams);
  const people = latestPerPerson([...records]).filter((r) => teams.has(r.team));
  const shared = people.flatMap((r) => (r.sharedResult ? [r.sharedResult] : []));
  const needed = Math.max(floor, MIN_SHARED);
  if (shared.length < needed) return { members: people.length, shared: shared.length, needed, results: [], stages: [] };
  return {
    members: people.length, shared: shared.length, needed,
    results: ORDER.map((id) => ({ id, name: QUADRANTS[id].name, n: shared.filter((s) => s.quadrant === id).length })),
    stages: STAGE_NAMES.map((name) => ({ name, n: shared.filter((s) => s.stage === name).length })).filter((s) => s.n > 0),
  };
}
