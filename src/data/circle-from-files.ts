// A page with no Circle yet can take one from the profile files it loads (Mohamed, 8 Dec: friendlier for
// people starting out or testing). Each profile file records the Circle its member saw (ADR-0010).
import type { CircleSnapshot, HubSettings, Response } from "@/data/assessment";
import { cleanCircleName } from "@/data/circle";

/**
 * The Circle most of these profiles were shared with (ties go to the first one loaded), or nothing when none says.
 * Among the files with that name the most private choice wins: team level if any of them says so, and the
 * largest number, so no member is shown in a way they did not agree to (ADR-0010, decision 130).
 */
export function circleFromProfiles(profiles: readonly Pick<Response, "sharedWith">[]): CircleSnapshot | undefined {
  const byName = new Map<string, CircleSnapshot[]>();
  for (const p of profiles) {
    const c = p.sharedWith;
    const name = c ? cleanCircleName(c.name) : "";
    if (!c || !name) continue;
    const key = name.toLowerCase();
    byName.set(key, [...(byName.get(key) ?? []), { ...c, name }]);
  }
  let best: CircleSnapshot[] | undefined;
  for (const list of byName.values()) if (!best || list.length > best.length) best = list;
  if (!best) return undefined;
  return {
    name: best[0].name,
    visibility: best.some((c) => c.visibility === "team") ? "team" : "person",
    minTeam: best.reduce((m, c) => (c.minTeam > m ? c.minTeam : m), best[0].minTeam),
  };
}

/** Only a page without a Circle is offered one: a Circle already set is never changed by a profile file. */
export function offerCircle(settings: Pick<HubSettings, "circleName">, profiles: readonly Pick<Response, "sharedWith">[]): CircleSnapshot | undefined {
  return cleanCircleName(settings.circleName) ? undefined : circleFromProfiles(profiles);
}

/** What else the question says about the files: the team they all name, and the files shared with other Circles. */
export interface OfferDetails {
  /** Set when every profile shared with the offered Circle names the same team. */
  team?: string;
  /** Other Circles named in the files, with how many files each, in the order they were loaded. */
  others: { name: string; files: number }[];
}

/** `pageTeam`: "Your team" already set on this page. It is never changed, so the question doesn't offer one then. */
export function offerDetails(profiles: readonly { sharedWith?: CircleSnapshot; team?: string }[], c: CircleSnapshot, pageTeam = ""): OfferDetails {
  const key = cleanCircleName(c.name).toLowerCase();
  const teams = new Set<string>();
  let mine = 0;
  const others = new Map<string, { name: string; files: number }>();
  for (const p of profiles) {
    const name = p.sharedWith ? cleanCircleName(p.sharedWith.name) : "";
    if (!name) continue;
    if (name.toLowerCase() === key) {
      mine++;
      teams.add(cleanCircleName(p.team));
    } else {
      const o = others.get(name.toLowerCase()) ?? { name, files: 0 };
      o.files++;
      others.set(name.toLowerCase(), o);
    }
  }
  const [only] = teams;
  const team = !cleanCircleName(pageTeam) && mine > 0 && teams.size === 1 && only ? only : undefined;
  return { team, others: [...others.values()] };
}

/**
 * The page's settings with the Circle from the files: its name, its view and its team size, for one team and several.
 * "Your team" is filled only when the page has none and every file names the same team.
 */
export function withCircle(settings: HubSettings, c: CircleSnapshot, team?: string): HubSettings {
  const next = { ...settings, circleName: cleanCircleName(c.name), visibility: c.visibility, minTeam: c.minTeam, minDepartment: c.minTeam };
  return team && !cleanCircleName(settings.circleTeam) ? { ...next, circleTeam: cleanCircleName(team) } : next;
}

const files = (n: number) => `${n} ${n === 1 ? "file was" : "files were"}`;

/** The question, in plain words. */
export function circleQuestion(c: CircleSnapshot, details: OfferDetails = { others: [] }): { title: string; description: string } {
  const name = cleanCircleName(c.name);
  const view = c.visibility === "team" ? "team level" : "each person";
  const size = c.minTeam === 1 ? "every team shown" : `teams with fewer than ${c.minTeam} people hidden`;
  const team = details.team ? ` Your team: "${details.team}".` : "";
  const others = details.others.length ? ` ${details.others.map((o) => `${files(o.files)} shared with "${o.name}"`).join(", ")}.` : "";
  return {
    title: `Use the Circle "${name}"?`,
    description: `These profiles were shared with "${name}": ${view}, ${size}.${team}${others} This page has no Circle yet. You can change it any time in Settings.`,
  };
}
