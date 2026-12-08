// Smallest team a view shows on its own, set per Circle: "Hide teams with fewer than N people".
// ADR-0044 (which supersedes ADR-0032's defaults): N is 5 by default, for one team and for several
// teams; the Circle can lower it to 1, 2 or 3. Teams under N are combined into one row, never dropped.
import type { CircleSnapshot, HubSettings } from "@/data/assessment";

export const FLOOR_OPTIONS = [1, 2, 3, 5] as const;
export type Floor = (typeof FLOOR_OPTIONS)[number];
export const DEFAULT_TEAM_FLOOR: Floor = 5;
export const DEFAULT_DEPARTMENT_FLOOR: Floor = 5;
/** Groups under this size get the "low confidence" label. It is a label only and never hides anything. */
export const LOW_CONFIDENCE_BELOW = 5;

export function isFloor(x: unknown): x is Floor {
  return FLOOR_OPTIONS.includes(x as Floor);
}

/** A view that spans more than one team is a department view. */
export function isDepartmentView(records: { team: string }[]): boolean {
  return new Set(records.map((r) => r.team)).size > 1;
}

/**
 * The highest value people agreed to when they shared at team level (the `minTeam` saved in their
 * profile file). A Circle that lowers N later can't go below it while their answers are loaded.
 */
export function agreedFloor(records: { sharedWith?: CircleSnapshot }[]): Floor | undefined {
  let max: Floor | undefined;
  for (const r of records) {
    const s = r.sharedWith;
    if (s?.visibility === "team" && (max === undefined || s.minTeam > max)) max = s.minTeam;
  }
  return max;
}

/** How many loaded people agreed to a higher value than the Circle's setting `n`. */
export function agreedAbove(records: { sharedWith?: CircleSnapshot }[], n: number): number {
  return records.filter((r) => r.sharedWith?.visibility === "team" && r.sharedWith.minTeam > n).length;
}

/** The Circle's own setting for the loaded profiles: one team or several teams. */
export function settingFloor(settings: Pick<HubSettings, "minTeam" | "minDepartment">, records: { team: string }[]): Floor {
  return isDepartmentView(records) ? settings.minDepartment : settings.minTeam;
}

/** The smallest team the current view may show: the Circle's setting, or more if people agreed to more. */
export function groupFloor(settings: Pick<HubSettings, "minTeam" | "minDepartment">, records: { team: string; sharedWith?: CircleSnapshot }[]): Floor {
  const own = settingFloor(settings, records);
  const agreed = agreedFloor(records);
  return agreed !== undefined && agreed > own ? agreed : own;
}

export const COMBINED_LABEL = "Small teams combined";

/** One row of a team breakdown: a team on its own, or the small teams combined. */
export interface TeamUnit { key: string; label: string; teams: string[]; n: number; combined: boolean }
export interface Combined {
  /** The rows, teams on their own first (largest first), then the combined row. Empty when the whole Circle is under N. */
  units: TeamUnit[];
  /** Which row each team is in. */
  unitOf: Map<string, TeamUnit>;
  /** Teams under N, now in the combined row. */
  small: number;
  /** Teams at or above N that joined the combined row so it reaches N. */
  joined: number;
}

/**
 * Combines teams under `min` people into one row (ADR-0044). If that row is still under `min`, the
 * next smallest team joins it, so no team can be worked out by subtracting the others from the total.
 * If everyone together is under `min`, there are no rows at all.
 */
export function combineSmallTeams(records: { team: string }[], min: number): Combined {
  const size = new Map<string, number>();
  for (const r of records) size.set(r.team, (size.get(r.team) ?? 0) + 1);
  const bySize = [...size].sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]));
  const total = records.length;
  const empty: Combined = { units: [], unitOf: new Map(), small: 0, joined: 0 };
  if (total === 0 || total < min) return empty;
  const pool: [string, number][] = bySize.filter(([, n]) => n < min);
  const small = pool.length;
  let pooled = pool.reduce((s, [, n]) => s + n, 0);
  const rest = bySize.filter(([, n]) => n >= min);
  let joined = 0;
  while (pool.length > 0 && pooled < min && rest.length > 0) {
    const next = rest.shift()!;
    pool.push(next);
    pooled += next[1];
    joined++;
  }
  const units: TeamUnit[] = rest.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([t, n]) => ({ key: `team:${t}`, label: t, teams: [t], n, combined: false }));
  if (pool.length > 0) {
    const teams = pool.map(([t]) => t).sort((a, b) => a.localeCompare(b));
    units.push({ key: "combined", label: combinedLabel(teams.length, pooled), teams, n: pooled, combined: true });
  }
  const unitOf = new Map<string, TeamUnit>();
  for (const u of units) for (const t of u.teams) unitOf.set(t, u);
  return { units, unitOf, small, joined };
}

export function combinedLabel(teams: number, people: number): string {
  return `${COMBINED_LABEL} (${teams} teams, ${people} people)`;
}

/** The one line the board shows when small teams are combined, for example "2 teams under 5 people are combined." */
export function combinedNote(c: Pick<Combined, "small" | "joined">, min: number): string {
  if (c.small === 0) return "";
  const under = `${c.small} ${c.small === 1 ? "team" : "teams"} under ${min} people`;
  const verb = c.small === 1 ? "is" : "are";
  return c.joined > 0
    ? `${under} ${verb} combined with the next smallest ${c.joined === 1 ? "team" : `${c.joined} teams`}. Change in Settings.`
    : `${under} ${verb} combined. Change in Settings.`;
}

/**
 * The floor for the Team board. "Several teams" is decided from every loaded profile (the Circle),
 * not from the filters, so picking one hidden team can't lower the floor. At team level a role
 * filter narrows a team to a subgroup that members were not told about, so it needs at least 2.
 */
export function boardFloor(
  settings: Pick<HubSettings, "minTeam" | "minDepartment" | "visibility">,
  all: { team: string; sharedWith?: CircleSnapshot }[],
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

/** The setting's own label in Settings: "Show every team" for 1, as the option says (PR #42 review). */
export function settingLabel(n: number): string {
  return n === 1 ? "Show every team" : `Hide teams with fewer than ${n} people`;
}

export function floorLabel(f: Floor): string {
  return f === 1 ? "1 (show every team, even a team of 1)" : `${f} people${f === DEFAULT_TEAM_FLOOR ? " (default)" : ""}`;
}

/** "How it works" under the setting in Settings, in plain words (ADR-0044). `n` is the Circle's number. */
export function smallTeamsHow(n: number): string[] {
  if (n === 1) {
    return [
      "Every team gets its own row, even a team of one, which shows that person's answers.",
      `Teams under ${LOW_CONFIDENCE_BELOW} people get a "low confidence" label. It hides nothing.`,
      "A person's choice comes first: if someone shared when the number was higher, the higher number applies while their answers are loaded.",
      "The number is in the invite link, so members see it before they share.",
    ];
  }
  return [
    `Teams with fewer than ${n} people don't get a row of their own. They are combined into one "${COMBINED_LABEL}" row, for example "${combinedLabel(2, n)}".`,
    `If the small teams together are still under ${n}, the next smallest team joins that row. That way no team can be worked out by subtracting the other rows from the total.`,
    "Totals count everyone, small teams included.",
    `If the whole Circle together has fewer than ${n} people, the board stays empty until more people share.`,
    `Comments from small teams show, signed "${COMBINED_LABEL}", with no team or role. That row can't be picked in the Team filter.`,
    "A person's choice comes first: if someone shared when the number was higher, the higher number applies while their answers are loaded.",
    "The number is in the invite link, so members see it before they share. Pick 1 to show every team, even a team of one.",
  ];
}

/** The fewest people a team needs before your own profile shows its average: someone to compare with, and N (ADR-0044, decision 130). */
export function teamAverageMin(settings: Pick<HubSettings, "minTeam" | "minDepartment">, records: { team: string; sharedWith?: CircleSnapshot }[]): number {
  return Math.max(2, groupFloor(settings, records));
}
