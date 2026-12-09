// The Circle's lead and direct reports (ADR-0033). IDs are compared like usage matching (ADR-0021, ADR-0045):
// a report can have a GitHub handle, a work email or both, and a profile matches on either.
import type { HubSettings, Response } from "@/data/assessment";
import { emailKey, handleKey } from "@/data/matching";

export const MEMBERS_MAX = 50;
/** GitHub handles: letters, digits and `-`; managed-user handles also use `_`. */
const HANDLE = /^[a-z0-9][a-z0-9_-]{0,49}$/;

/** One direct report: a GitHub handle, a work email, or both. At least one is set. */
export interface Member { handle?: string; email?: string }

/** One handle, trimmed, without `@`, lowercase. Empty when it can't be a GitHub handle. */
export function cleanHandle(x: unknown): string {
  if (typeof x !== "string") return "";
  const h = handleKey(x);
  return HANDLE.test(h) ? h : "";
}

const SPLIT = /[\s,;]+/;

/** The people on one line of text: each handle starts a person; an email joins the handle before it on the same line. */
function membersOfLine(line: string): Member[] {
  const out: Member[] = [];
  let last: Member | undefined;
  for (const part of line.split(SPLIT)) {
    const handle = cleanHandle(part);
    const email = handle ? "" : emailKey(part);
    if (handle) { last = { handle }; out.push(last); }
    else if (email && last && !last.email) last.email = email;
    else if (email) { last = { email }; out.push(last); }
  }
  return out;
}

function memberOf(x: unknown): Member[] {
  if (typeof x === "string") return membersOfLine(x);
  if (!x || typeof x !== "object") return [];
  const o = x as Record<string, unknown>;
  const handle = cleanHandle(o.handle);
  const email = emailKey(o.email);
  return handle || email ? [{ ...(handle ? { handle } : {}), ...(email ? { email } : {}) }] : [];
}

/**
 * Up to 50 people from a list or from text: one person per line, as a GitHub handle, a work email, or a handle
 * followed by its email. Several handles on one line (or separated by commas) are several people, as before.
 * A person named twice is kept once, with any ID the second mention adds.
 */
export function cleanMembers(x: unknown, max = MEMBERS_MAX): Member[] {
  const parts = Array.isArray(x) ? x.flatMap(memberOf) : typeof x === "string" ? x.split(/\r?\n/).flatMap(membersOfLine) : [];
  const out: Member[] = [];
  for (const p of parts) {
    const same = out.filter((m) => (p.handle && m.handle === p.handle) || (p.email && m.email === p.email));
    if (same.length) {
      // A line can join two entries, one with the handle and one with the email: they become one person (PR #49 review).
      const [keep, other] = same;
      const clash = other && ((keep.handle && other.handle) || (keep.email && other.email));
      if (other && !clash) { keep.handle ??= other.handle; keep.email ??= other.email; out.splice(out.indexOf(other), 1); }
      if (!keep.handle && p.handle && !out.some((m) => m.handle === p.handle)) keep.handle = p.handle;
      if (!keep.email && p.email && !out.some((m) => m.email === p.email)) keep.email = p.email;
      continue;
    }
    if (out.length >= max) break;
    out.push({ ...p });
  }
  return out;
}

/** The list as a team pack keeps it: a report with only a handle stays a plain string, so older releases still read it (PR #49 review). */
export function membersForPack(members: readonly Member[]): (string | Member)[] {
  return members.map((m) => (m.email ? { ...m } : m.handle ?? ""));
}

/** How a report is named in lists: the handle, or the email when there is no handle. */
export function memberLabel(m: Member): string {
  return m.handle || m.email || "";
}

/** The list as the lead edits it: one person per line, handle then email. */
export function membersText(members: readonly Member[]): string {
  return members.map((m) => [m.handle, m.email].filter(Boolean).join(" ")).join("\n");
}

/** Parts of the text that are neither GitHub handles nor work emails, so the lead can fix them. */
export function rejectedMembers(text: string): string[] {
  return text.split(SPLIT).filter((p) => p.trim() && !cleanHandle(p) && !emailKey(p));
}

/** The IDs a profile or a report is matched on: the handle (ending removed) and the work email. */
function idsOf(x: { handle?: string; email?: string }, suffix: string): string[] {
  return [handleKey(x.handle, suffix), emailKey(x.email)].filter(Boolean);
}

export interface Roster {
  /** True when the lead listed direct reports. */
  active: boolean;
  /** Direct reports with at least one loaded profile, by handle (or email when they have no handle). */
  shared: string[];
  /** Direct reports with no loaded profile yet. */
  waiting: string[];
  /** Profiles from people who are neither the lead nor on the list. Only filled when the list is active. */
  outside: Response[];
  /** Profiles with no handle and no work email: they can't be matched to the list, so they are neither in nor out. */
  noId: Response[];
  /** Ids of the lead's own profiles. */
  leadIds: Set<string>;
}

export function roster(records: Response[], s: Pick<HubSettings, "lead" | "members" | "handleSuffix">): Roster {
  const lead = handleKey(s.lead, s.handleSuffix);
  // The lead is never one of their own reports, even when their handle is on the list.
  // A report named twice once the handle ending is removed (`ana` and `ana_acme`) counts once, keeping every ID
  // either entry had (PR #49 review).
  const members: { label: string; ids: string[] }[] = [];
  for (const m of s.members) {
    const ids = idsOf(m, s.handleSuffix);
    if (lead && m.handle && ids[0] === lead) continue;
    const same = members.find((x) => ids.some((k) => x.ids.includes(k)));
    if (same) same.ids = [...new Set([...same.ids, ...ids])];
    else members.push({ label: memberLabel(m), ids });
  }
  // A handle on one line and the same person's email on another are one report once a profile carries both
  // (PR #49 review): one profile never counts for two people.
  for (const r of records) {
    const ids = idsOf(r, s.handleSuffix);
    const hits = members.filter((m) => m.ids.some((k) => ids.includes(k)));
    if (hits.length < 2) continue;
    hits[0].ids = [...new Set(hits.flatMap((m) => m.ids))];
    for (const h of hits.slice(1)) members.splice(members.indexOf(h), 1);
  }
  const memberIds = new Set(members.flatMap((m) => m.ids));
  const have = new Set(records.flatMap((r) => idsOf(r, s.handleSuffix)));
  const leadIds = new Set(lead ? records.filter((r) => handleKey(r.handle, s.handleSuffix) === lead).map((r) => r.id) : []);
  const active = members.length > 0;
  const shared = (m: { ids: string[] }) => m.ids.some((k) => have.has(k));
  return {
    active,
    shared: members.filter(shared).map((m) => m.label),
    waiting: members.filter((m) => !shared(m)).map((m) => m.label),
    outside: active ? records.filter((r) => { const ids = idsOf(r, s.handleSuffix); return ids.length > 0 && !leadIds.has(r.id) && !ids.some((k) => memberIds.has(k)); }) : [],
    noId: active ? records.filter((r) => idsOf(r, s.handleSuffix).length === 0) : [],
    leadIds,
  };
}

/** The profiles that count in team averages: without the lead's own when they chose so. */
export function countedRecords(records: Response[], s: Pick<HubSettings, "lead" | "members" | "handleSuffix" | "countLead">): Response[] {
  if (s.countLead || !s.lead) return records;
  const { leadIds } = roster(records, s);
  return leadIds.size ? records.filter((r) => !leadIds.has(r.id)) : records;
}

/** True when the lead's own handle is on the list of reports (it is not counted as a report). */
export function leadInList(s: Pick<HubSettings, "lead" | "members" | "handleSuffix">): boolean {
  const lead = handleKey(s.lead, s.handleSuffix);
  return !!lead && s.members.some((m) => handleKey(m.handle, s.handleSuffix) === lead);
}

/** True when "Add to Circle" can add one more person. Counts the saved list as is, the lead's handle included when it is on it (PR #21 review). */
export function hasRoom(members: readonly Member[]): boolean {
  return cleanMembers(members).length < MEMBERS_MAX;
}

/** Adds one person (their handle, email or both) to the list, if there is room. */
export function addMember(members: readonly Member[], who: { handle?: string; email?: string }): Member[] {
  return cleanMembers([...members, who]);
}
