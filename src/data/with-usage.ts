// After any load: merge the new canonical usage days, refresh the team scopes and set a baseline for each team
// that has none yet (ADR-0038, ADR-0042). One function, so Files & data and Split metrics do the same.
import type { HubSettings, Response } from "@/data/assessment";
import { activityKey, mergeActivity, mergeRepoActivity, type RepoActivityDay, type ToolActivityDay } from "@/data/canonical";
import { groupFloor } from "@/data/floors";
import type { HandleLink } from "@/data/matching";
import { addFileEntries, type FileEntry } from "@/data/file-history";
import type { UserMetric } from "@/data/usage";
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

/** Repository days from GitHub's repository-level report, added to what is loaded (the newer file wins a day). */
export function withRepoDays<T extends { repoActivity: RepoActivityDay[] }>(cur: T, add: readonly RepoActivityDay[]): T {
  return add.length ? { ...cur, repoActivity: mergeRepoActivity(cur.repoActivity, add) } : cur;
}

/** One usage file loaded on its own (Split metrics, "Where am I with AI?"): its people's summaries, its days and its line in the file list. */
export function withUsageFile<T extends Parts & { metrics: UserMetric[]; files: FileEntry[] }>(cur: T, metrics: readonly UserMetric[], add: readonly ToolActivityDay[], entry: FileEntry): { next: T; baselinesSet: string[] } {
  const keys = new Set(metrics.map((m) => m.login.toLowerCase()));
  const { next, baselinesSet } = withUsage(cur, add);
  return { next: { ...next, metrics: [...cur.metrics.filter((m) => !keys.has(m.login.toLowerCase())), ...metrics], files: addFileEntries(cur.files, [entry]) }, baselinesSet };
}

/** A usage file loaded on "Where am I with AI?", kept in the tab so it can be removed on its own (Mohamed, 10 Dec). */
export interface LoadedUsage { name: string; metrics: readonly UserMetric[]; activity: readonly ToolActivityDay[] }

/**
 * Takes one loaded usage file off the page: its days and its people's summaries go, and where another file still
 * loaded has the same day or person, that file's copy comes back. Scopes and baselines stay as they are. Only files
 * loaded on "Where am I with AI?" come back: a day from a file loaded in Files and data that the removed file had
 * replaced is not restored (load that file again there).
 */
export function withoutUsageFile<T extends { metrics: UserMetric[]; activity: ToolActivityDay[] }>(cur: T, removed: LoadedUsage, remaining: readonly LoadedUsage[]): T {
  const days = new Set(removed.activity.map(activityKey));
  const logins = new Set(removed.metrics.map((m) => m.login.toLowerCase()));
  const backDays = remaining.flatMap((f) => f.activity.filter((d) => days.has(activityKey(d))));
  const backMetrics = remaining.flatMap((f) => f.metrics.filter((m) => logins.has(m.login.toLowerCase())));
  const kept = cur.metrics.filter((m) => !(logins.has(m.login.toLowerCase()) && m.file === removed.name));
  const keptLogins = new Set(kept.map((m) => m.login.toLowerCase()));
  return {
    ...cur,
    activity: mergeActivity(cur.activity.filter((d) => !days.has(activityKey(d))), backDays),
    // The newest remaining file wins for a person, as when it was loaded.
    metrics: [...kept, ...[...new Map(backMetrics.filter((m) => !keptLogins.has(m.login.toLowerCase())).map((m) => [m.login.toLowerCase(), m])).values()]],
  };
}

/**
 * The files loaded on "Where am I with AI?" that are still on the page: at least one of their own days is still loaded
 * (the same row, not only the same day). A later file of the same person keeps the earlier one listed as long as some
 * of its days remain; "Remove usage metrics" in Files and data takes them all off (PR #57 review).
 */
export function liveUsage(files: readonly LoadedUsage[], activity: readonly ToolActivityDay[]): LoadedUsage[] {
  const onPage = new Set(activity);
  return files.filter((f) => f.activity.some((d) => onPage.has(d)));
}
