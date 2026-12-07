// A Circle is the group that shares its profiles with one lead (ADR-0008).
// The lead chooses openly what they will see (ADR-0010). The invite link carries
// only the Circle name and that choice, never any data (ADR-0006, ADR-0022).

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

export interface CircleInvite { name: string; visibility: Visibility }

/**
 * Reads an invite from the query part of a hash route, for example `?circle=Platform&view=team`.
 * Returns null unless both a usable name and a known view are present.
 */
export function readInvite(search: string): CircleInvite | null {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const name = cleanCircleName(params.get("circle"));
  const view = params.get("view");
  if (!name || !isVisibility(view)) return null;
  return { name, visibility: view };
}

/** Builds the link a lead sends to their Circle. `base` is the page address without the hash. */
export function inviteLink(base: string, invite: CircleInvite): string {
  const params = new URLSearchParams({ circle: cleanCircleName(invite.name), view: invite.visibility });
  return `${base.split("#")[0]}#/?${params.toString()}`;
}

/** The "Who sees your answers" text, shown before anyone fills in or shares a profile. */
export function audienceText(circleName: string, visibility: Visibility): string {
  const name = cleanCircleName(circleName);
  if (!name) return "Only you, until you send your profile file to someone.";
  return visibility === "team"
    ? `You're sharing with ${name}. Your lead chose team level, so the app shows them team averages and comments with no names, not your own answers. The profile file you send still holds your answers and any name you enter. Leave the name blank if you prefer.`
    : `You're sharing with ${name}. Your lead chose to see each person, so they'll see your name and your answers. They use them to help you grow, not to appraise you.`;
}

export const COACHING_NOTE =
  "This is a coaching tool, not an audit tool. Use it to find where people need time, training or setup. Never use it to rate, rank or appraise people. The answers show how people experience Copilot today, not how well they do their job.";
