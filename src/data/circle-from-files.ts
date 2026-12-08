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

/** The page's settings with the Circle from the files: its name, its view and its team size, for one team and several. */
export function withCircle(settings: HubSettings, c: CircleSnapshot): HubSettings {
  return { ...settings, circleName: cleanCircleName(c.name), visibility: c.visibility, minTeam: c.minTeam, minDepartment: c.minTeam };
}

/** The question, in plain words. */
export function circleQuestion(c: CircleSnapshot): { title: string; description: string } {
  const name = cleanCircleName(c.name);
  const view = c.visibility === "team" ? "team level" : "each person";
  const size = c.minTeam === 1 ? "every team shown" : `teams with fewer than ${c.minTeam} people hidden`;
  return {
    title: `Use the Circle "${name}"?`,
    description: `These profiles were shared with "${name}": ${view}, ${size}. This page has no Circle yet. You can change it any time in Settings.`,
  };
}
