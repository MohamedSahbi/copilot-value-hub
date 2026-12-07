import { SAMPLE_RESPONSES, type Response } from "@/data/assessment";
import { hasCosts, type Costs } from "@/data/costs";

// The demo: invented teams and people, loaded only when someone asks for it (not on first open),
// so a real Circle never starts with someone else's data on its board.

const SAMPLE_IDS = new Set(SAMPLE_RESPONSES.map((r) => r.id));

/** The sample developer whose profile the demo offers to open: a junior developer with tips and a growth plan. */
export const DEMO_PROFILE_ID = "seed-2";

export function isSample(r: Pick<Response, "id">): boolean {
  return SAMPLE_IDS.has(r.id);
}

/** True while any of the demo's invented people are on the page. */
export function inDemo(records: readonly Response[]): boolean {
  return records.some(isSample);
}

/** Adds the demo's people to what is loaded, once. What the person loaded or filled in stays. */
export function withDemo(records: readonly Response[]): Response[] {
  const have = new Set(records.map((r) => r.id));
  return [...SAMPLE_RESPONSES.filter((r) => !have.has(r.id)), ...records];
}

/** Takes the demo's people out again and keeps everything else. */
export function withoutDemo(records: readonly Response[]): Response[] {
  return records.filter((r) => !isSample(r));
}

/** Nothing loaded or typed in yet: no profiles, no usage rows and no costs. The landing page shows then. */
export function nothingLoaded(state: { records: readonly unknown[]; metrics: readonly unknown[]; costs: Costs }): boolean {
  return state.records.length === 0 && state.metrics.length === 0 && !hasCosts(state.costs);
}
