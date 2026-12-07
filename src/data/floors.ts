// Smallest group a view shows, set per Circle (ADR-0032, which supersedes ADR-0011).
// The lead's own team has no floor by default: a team of one is still a team.
// Views across several teams (department views) default to 3.
import type { HubSettings } from "@/data/assessment";

export const FLOOR_OPTIONS = [1, 2, 3, 5] as const;
export type Floor = (typeof FLOOR_OPTIONS)[number];
export const DEFAULT_TEAM_FLOOR: Floor = 1;
export const DEFAULT_DEPARTMENT_FLOOR: Floor = 3;
/** Groups under this size get the "low confidence" label. It is a label only and never hides anything. */
export const LOW_CONFIDENCE_BELOW = 5;

export function isFloor(x: unknown): x is Floor {
  return FLOOR_OPTIONS.includes(x as Floor);
}

/** A view that spans more than one team is a department view. */
export function isDepartmentView(records: { team: string }[]): boolean {
  return new Set(records.map((r) => r.team)).size > 1;
}

/** The smallest group the current view may show. */
export function groupFloor(settings: Pick<HubSettings, "minTeam" | "minDepartment">, records: { team: string }[]): Floor {
  return isDepartmentView(records) ? settings.minDepartment : settings.minTeam;
}

export function lowConfidence(n: number): boolean {
  return n < LOW_CONFIDENCE_BELOW;
}

export const LOW_CONFIDENCE_TEXT = `Few answers: with under ${LOW_CONFIDENCE_BELOW} people, one person's week moves the average a lot. Read with care.`;

export function floorLabel(f: Floor): string {
  return f === 1 ? "Show every team, even a team of one" : `Show groups of ${f} or more people`;
}
