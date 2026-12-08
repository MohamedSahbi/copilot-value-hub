// After any load: merge the new canonical usage days, refresh the team scopes and set a baseline for each team
// that has none yet (ADR-0038, ADR-0042). One function, so Files & data and Split metrics do the same.
import type { HubSettings, Response } from "@/data/assessment";
import { mergeActivity, type ToolActivityDay } from "@/data/canonical";
import { groupFloor } from "@/data/floors";
import type { HandleLink } from "@/data/matching";
import { ensureBaselines, teamByPerson, teamScopes, type Scope } from "@/data/scope";

interface Parts { records: Response[]; settings: HubSettings; handleLinks: HandleLink[]; activity: ToolActivityDay[]; scopes: Scope[] }

/** `known`: scopes as they are before the new ones from a pack are added. Returns the new parts and the teams that got a baseline now. */
export function withUsage<T extends Parts>(cur: T, add: readonly ToolActivityDay[], packScopes: readonly Scope[] = []): { next: T; baselinesSet: string[] } {
  const activity = mergeActivity(cur.activity, add);
  // A pack's teams keep their baselines; a team seen for the first time with enough people gets one now.
  const known = [...cur.scopes.filter((s) => !packScopes.some((n) => n.id === s.id)), ...packScopes];
  const scopes = teamScopes(cur.records, known, cur.settings.handleSuffix);
  // The same team size rule as every other team number: the Circle's, or the higher one a member agreed to (decision 130).
  const min = groupFloor(cur.settings, cur.records);
  const based = ensureBaselines(scopes, activity, teamByPerson(activity, cur.records, cur.settings.handleSuffix, cur.handleLinks), min);
  return { next: { ...cur, activity, scopes: based.scopes }, baselinesSet: based.set };
}
