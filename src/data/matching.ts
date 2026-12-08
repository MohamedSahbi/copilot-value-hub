// Matching people across files by GitHub handle, kept simple (ADR-0021):
// lowercase, one optional suffix to strip, and manual pairs set by the lead. No fuzzy matching.
import type { Response } from "@/data/assessment";
import type { UserMetric } from "@/data/usage";

/** A usage-export login that the lead paired by hand with a profile handle. */
export interface HandleLink { login: string; handle: string }

export const SUFFIX_MAX = 30;

/** Drops the in-memory match key before a usage row is matched again. */
export function withoutMatchKey(m: UserMetric): UserMetric {
  const out = { ...m };
  delete out.matchKey;
  return out;
}

/** A usage row as it is saved: no match key and no file name, which are memory only. */
export function forSaving(m: UserMetric): UserMetric {
  const out = withoutMatchKey(m);
  delete out.file;
  return out;
}

/** Keeps a suffix setting safe and comparable: lowercase letters, digits, `_` and `-` only. */
export function cleanSuffix(x: unknown): string {
  if (typeof x !== "string") return "";
  const s = x.trim().toLowerCase();
  return /^[a-z0-9_-]{1,30}$/.test(s) ? s : "";
}

/** The form used to compare handles: trimmed, no leading `@`, lowercase, suffix removed when set. */
export function handleKey(handle: string | undefined | null, suffix = ""): string {
  if (!handle) return "";
  let k = handle.trim().replace(/^@/, "").toLowerCase();
  const sfx = cleanSuffix(suffix);
  if (sfx && k.endsWith(sfx) && k.length > sfx.length) k = k.slice(0, -sfx.length);
  return k;
}

export interface UsageMatch {
  /** The usage rows, each with `matchKey` set to the handle of the profile it belongs to, when found. */
  metrics: UserMetric[];
  /** Usage rows with no profile. */
  unmatchedLogins: UserMetric[];
  /** Profiles with no usage row, one per handle (or per profile when there is no handle). */
  unmatchedProfiles: Response[];
  /** Profile handles that more than one usage login matched (for example `foo` and `foo_acme`). The first is used. */
  duplicates: string[];
}

export function matchUsage(metrics: UserMetric[], records: Response[], suffix: string, links: HandleLink[]): UsageMatch {
  const byKey = new Map<string, string>();
  const plain = new Set<string>();
  for (const r of records) {
    const h = handleKey(r.handle);
    if (!h) continue;
    plain.add(h);
    const k = handleKey(r.handle, suffix);
    if (!byKey.has(k)) byKey.set(k, h);
  }
  const linked = new Map(links.map((l) => [handleKey(l.login), handleKey(l.handle)]));
  const out = metrics.map((m): UserMetric => {
    const login = handleKey(m.login);
    const link = linked.get(login);
    const matchKey = link && plain.has(link) ? link : plain.has(login) ? login : byKey.get(handleKey(m.login, suffix));
    const rest = withoutMatchKey(m);
    return matchKey ? { ...rest, matchKey } : rest;
  });
  const used = new Set(out.flatMap((m) => (m.matchKey ? [m.matchKey] : [])));
  const seen = new Set<string>();
  const unmatchedProfiles = records.filter((r) => {
    const h = handleKey(r.handle);
    if (!h) return true;
    if (used.has(h) || seen.has(h)) return false;
    seen.add(h);
    return true;
  });
  const counts = new Map<string, number>();
  for (const m of out) if (m.matchKey) counts.set(m.matchKey, (counts.get(m.matchKey) ?? 0) + 1);
  const duplicates = [...counts].filter(([, n]) => n > 1).map(([k]) => k).sort();
  return { metrics: out, unmatchedLogins: out.filter((m) => !m.matchKey), unmatchedProfiles, duplicates };
}

/** Adds or replaces the pair for one login. An empty handle removes it. */
export function setLink(links: HandleLink[], login: string, handle: string): HandleLink[] {
  const k = handleKey(login);
  const rest = links.filter((l) => handleKey(l.login) !== k);
  return handle ? [...rest, { login, handle }] : rest;
}
