// A page with no Circle yet can take one from the profile files it loads (Mohamed, 8 Dec: friendlier for
// people starting out or testing). Each profile file records the Circle its member saw (ADR-0010).
import type { CircleSnapshot, HubSettings, Response } from "@/data/assessment";

/** The Circle most of these profiles were shared with, or nothing when none says. Ties go to the first one loaded. */
export function circleFromProfiles(profiles: readonly Pick<Response, "sharedWith">[]): CircleSnapshot | undefined {
  const seen = new Map<string, { circle: CircleSnapshot; n: number }>();
  for (const p of profiles) {
    const c = p.sharedWith;
    if (!c?.name.trim()) continue;
    const key = `${c.name.trim().toLowerCase()}|${c.visibility}|${c.minTeam}`;
    const cur = seen.get(key);
    if (cur) cur.n++; else seen.set(key, { circle: c, n: 1 });
  }
  let best: { circle: CircleSnapshot; n: number } | undefined;
  for (const v of seen.values()) if (!best || v.n > best.n) best = v;
  return best?.circle;
}

/** Only a page without a Circle is offered one: a Circle already set is never changed by a profile file. */
export function offerCircle(settings: Pick<HubSettings, "circleName">, profiles: readonly Pick<Response, "sharedWith">[]): CircleSnapshot | undefined {
  return settings.circleName.trim() ? undefined : circleFromProfiles(profiles);
}

/** The page's settings with the Circle from the files: its name, its view and its team size, for one team and several. */
export function withCircle(settings: HubSettings, c: CircleSnapshot): HubSettings {
  return { ...settings, circleName: c.name.trim(), visibility: c.visibility, minTeam: c.minTeam, minDepartment: c.minTeam };
}

/** The question, in plain words. */
export function circleQuestion(c: CircleSnapshot): { title: string; description: string } {
  const view = c.visibility === "team" ? "team level" : "each person";
  const size = c.minTeam === 1 ? "every team shown" : `teams with fewer than ${c.minTeam} people hidden`;
  return {
    title: `Use the Circle "${c.name.trim()}"?`,
    description: `These profiles were shared with "${c.name.trim()}": ${view}, ${size}. This page has no Circle yet. You can change it any time in Settings.`,
  };
}
