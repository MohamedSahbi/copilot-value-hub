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

/**
 * The floor for the Team board. "Several teams" is decided from every loaded profile (the Circle),
 * not from the filters, so picking one hidden team can't lower the floor. At team level a role
 * filter narrows a team to a subgroup that members were not told about, so it needs at least 2.
 */
export function boardFloor(
  settings: Pick<HubSettings, "minTeam" | "minDepartment" | "visibility">,
  all: { team: string }[],
  roleFiltered: boolean,
): number {
  const base = groupFloor(settings, all);
  return settings.visibility === "team" && roleFiltered ? Math.max(base, 2) : base;
}

/**
 * Who a comment is from. At team level the role is left out when fewer than `max(2, floor)` people
 * in that team share it, so a comment can't point to the only tester in a team.
 */
export function voiceAuthor(
  r: { role: string; team: string },
  all: { role: string; team: string }[],
  floor: number,
  teamLevel: boolean,
): string {
  if (!teamLevel) return `${r.role}, ${r.team}`;
  const sameRole = all.filter((x) => x.team === r.team && x.role === r.role).length;
  return sameRole >= Math.max(2, floor) ? `${r.role}, ${r.team}` : r.team;
}

/**
 * Whether a comment may be shown. Its team must reach the floor. At team level with a role filter,
 * the filter already names the role, so at least `max(2, floor)` people in that team must share it.
 */
export function voiceVisible(
  r: { team: string },
  teamSize: number,
  shown: { team: string }[],
  floor: number,
  teamLevel: boolean,
  roleFiltered: boolean,
): boolean {
  if (teamSize < floor) return false;
  if (!teamLevel || !roleFiltered) return true;
  // `boardFloor` already raises the floor to 2 here; max(2, …) is kept as a guard so this rule holds on its own.
  return shown.filter((x) => x.team === r.team).length >= Math.max(2, floor);
}

export function lowConfidence(n: number): boolean {
  return n < LOW_CONFIDENCE_BELOW;
}

export const LOW_CONFIDENCE_TEXT = `Few answers: with under ${LOW_CONFIDENCE_BELOW} people, one person's week moves the average a lot. Read with care.`;

export function floorLabel(f: Floor): string {
  return f === 1 ? "Always show it, even if 1 person shared" : `Hide it if fewer than ${f} people shared`;
}
