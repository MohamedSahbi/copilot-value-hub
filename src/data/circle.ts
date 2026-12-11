// A Circle is the group that shares its profiles with one lead (ADR-0008).
// The lead chooses openly what they will see (ADR-0010). The invite link carries
// only the Circle name, that choice and the smallest group shown, never any data (ADR-0006, ADR-0022, ADR-0032).
import { DEFAULT_TEAM_FLOOR, isFloor, type Floor } from "@/data/floors";

export type Visibility = "team" | "person";

export const VISIBILITY_OPTIONS: { value: Visibility; label: string; hint: string }[] = [
  { value: "team", label: "Team level", hint: "The app shows you averages for each team and comments with no names. It doesn't show you anyone's own answers or scores. The files people send you still hold their answers and any name they entered." },
  { value: "person", label: "Each person", hint: "You see each person's profile, answers and name. Team averages are shown too." },
];

export const CIRCLE_NAME_MAX = 60;

export function isVisibility(x: unknown): x is Visibility {
  return x === "team" || x === "person";
}

/** Trims, drops control characters and caps the length. The result is shown as text only (ADR-0028). */
export function cleanCircleName(x: unknown): string {
  if (typeof x !== "string") return "";
  // eslint-disable-next-line no-control-regex
  return x.replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim().slice(0, CIRCLE_NAME_MAX).trim();
}

export interface CircleInvite {
  name: string;
  /** The lead's team name, filled in for members when they make their profile on `/me`. Empty when not set. */
  team: string;
  visibility: Visibility;
  minTeam: Floor;
  /** Sections the lead switched off (ADR-0015), so members see the same questions. */
  off: string[];
  /**
   * True when the lead turned "Costs per team" on, so members are told openly (ADR-0040, ADR-0010); false when off.
   * Undefined for a link made before B3c, which did not say when cost was off: it keeps the value saved for that Circle.
   */
  costs?: boolean;
}

/**
 * Reads an invite from the query part of a hash route, for example `?circle=Platform&view=team&min=1`.
 * Returns null unless both a usable name and a known view are present. A missing or unknown `min`
 * (links made before ADR-0032) means the default: every team is shown.
 */
export function readInvite(search: string): CircleInvite | null {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const name = cleanCircleName(params.get("circle"));
  const view = params.get("view");
  if (!name || !isVisibility(view)) return null;
  const min = Number(params.get("min"));
  // Section keys only: unknown ones are dropped later by `normalizeSettings`.
  const off = [...new Set((params.get("off") ?? "").split(",").filter((k) => /^[a-z]{1,20}$/.test(k)))].slice(0, 12);
  return { name, team: cleanCircleName(params.get("team")), visibility: view, minTeam: isFloor(min) ? min : DEFAULT_TEAM_FLOOR, off, costs: costFlag(params.get("cost")) };
}

const costFlag = (v: string | null): boolean | undefined => (v === "1" ? true : v === "0" ? false : undefined);

/** Builds the link a lead sends to their Circle. `base` is the page address without the hash. */
export function inviteLink(base: string, invite: CircleInvite): string {
  const params = new URLSearchParams({ circle: cleanCircleName(invite.name), view: invite.visibility, min: String(invite.minTeam) });
  if (invite.off.length) params.set("off", invite.off.join(","));
  const team = cleanCircleName(invite.team);
  if (team) params.set("team", team);
  // Always said, on or off, so a link without it is known to be an older one (B3c).
  params.set("cost", invite.costs ? "1" : "0");
  return `${base.split("#")[0]}#/?${params.toString()}`;
}

/** The "Who sees your answers" text, shown before anyone fills in or shares a profile. */
export function audienceText(circleName: string, visibility: Visibility, minTeam: Floor = DEFAULT_TEAM_FLOOR, costs = false): string {
  const name = cleanCircleName(circleName);
  if (!name) return "Only you, until you send your profile file to someone.";
  const base = visibility === "team"
    ? `You're sharing with ${name}. Your lead chose team level, so the app shows them team averages and comments with no names, not your own answers. The profile file you send still holds your answers and any name you enter. Leave the name blank if you prefer.`
    : `You're sharing with ${name}. Your lead chose to see each person, so they'll see your name and your answers. They use them to help you grow, not to appraise you.`;
  const withTeams = visibility === "team" ? `${base} ${smallTeamText(minTeam)}` : base;
  return costs ? `${withTeams} ${COST_TEXT}` : withTeams;
}

/** What members are told when their lead turns "Costs per team" on (ADR-0040). */
export const COST_TEXT = "Your lead can see cost for this team: licences, AI credits and an hourly cost per team, never per person.";

/** Tells a member plainly what a team-level average means for a small team (ADR-0032). */
export function smallTeamText(minTeam: Floor): string {
  return minTeam === 1
    ? "Teams of any size are shown. If you're the only one in your team, the team average is your own answers."
    : `Teams with fewer than ${minTeam} people are not shown on their own: they are combined with other small teams.`;
}

export const COACHING_NOTE =
  "This is a coaching tool, not an audit tool. Use it to find where people need time, training or setup. Never use it to rate, rank or appraise people. The answers show how people experience Copilot today, not how well they do their job.";

/** Two Circle names name the same Circle when they match without case or extra spaces. */
export function sameCircle(a: string, b: string): boolean {
  const k = (x: string) => x.trim().replace(/\s+/g, " ").toLowerCase();
  return k(a) === k(b);
}
