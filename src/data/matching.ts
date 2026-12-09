// Matching people across files, kept simple (ADR-0021, ADR-0045): a person can have a GitHub handle and a work
// email, and a file matches on either. Lowercase, one optional handle ending to strip, and manual pairs set by the
// lead. No fuzzy matching, and nothing is hashed here.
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

export const EMAIL_MAX = 120;
/**
 * A plain work email, no looser than the browser's own email field (it also needs a dot): a simple local part, then domain labels of
 * letters, digits and inner hyphens, with at least one dot. No quotes or brackets that could break a list or a page.
 */
const EMAIL = /^[a-z0-9.!#$%&*+/=?^_{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;

/** A work email trimmed and lowercased, or empty when it isn't one. */
export function emailKey(x: unknown): string {
  if (typeof x !== "string") return "";
  const e = x.trim().toLowerCase();
  return e.length <= EMAIL_MAX && EMAIL.test(e) ? e : "";
}

/** The ID a person is known by on this page: their GitHub handle, or their work email when they gave no handle. */
export function personKey(r: { handle?: string; email?: string }): string {
  return handleKey(r.handle) || emailKey(r.email);
}

export interface UsageMatch {
  /** The usage rows, each with `matchKey` set to the handle of the profile it belongs to, when found. */
  metrics: UserMetric[];
  /** Usage rows with no profile. */
  unmatchedLogins: UserMetric[];
  /** Profiles with no usage row, one per person (or per profile when it has no handle and no email). */
  unmatchedProfiles: Response[];
  /** Profile handles that more than one usage login matched (for example `foo` and `foo_acme`). The first is used. */
  duplicates: string[];
}

/**
 * Gives each usage row the key of the profile it belongs to. A row matches a profile's handle (with or without the
 * handle ending), its work email (tools that name people by email, ADR-0045), or a pair the lead set by hand.
 */
export function matchUsage(metrics: UserMetric[], records: Response[], suffix: string, links: HandleLink[]): UsageMatch {
  const byKey = new Map<string, string>();
  const byEmail = new Map<string, string>();
  const plain = new Set<string>();
  for (const r of records) {
    const p = personKey(r);
    if (!p) continue;
    plain.add(p);
    const e = emailKey(r.email);
    if (e && !byEmail.has(e)) byEmail.set(e, p);
    if (!r.handle) continue;
    const k = handleKey(r.handle, suffix);
    if (!byKey.has(k)) byKey.set(k, p);
  }
  const linked = new Map(links.map((l) => [handleKey(l.login), handleKey(l.handle)]));
  const out = metrics.map((m): UserMetric => {
    const login = handleKey(m.login);
    const link = linked.get(login);
    const matchKey = link && plain.has(link) ? link : plain.has(login) ? login : byEmail.get(login) ?? byKey.get(handleKey(m.login, suffix));
    const rest = withoutMatchKey(m);
    return matchKey ? { ...rest, matchKey } : rest;
  });
  const used = new Set(out.flatMap((m) => (m.matchKey ? [m.matchKey] : [])));
  const seen = new Set<string>();
  const unmatchedProfiles = records.filter((r) => {
    const h = personKey(r);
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
