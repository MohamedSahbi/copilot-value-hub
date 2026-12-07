// The Circle's lead and direct reports (ADR-0033). Handles are compared like usage matching (ADR-0021).
import type { HubSettings, Response } from "@/data/assessment";
import { handleKey } from "@/data/matching";

export const MEMBERS_MAX = 50;
/** GitHub handles: letters, digits and `-`; managed-user handles also use `_`. */
const HANDLE = /^[a-z0-9][a-z0-9_-]{0,49}$/;

/** One handle, trimmed, without `@`, lowercase. Empty when it can't be a GitHub handle. */
export function cleanHandle(x: unknown): string {
  if (typeof x !== "string") return "";
  const h = handleKey(x);
  return HANDLE.test(h) ? h : "";
}

/** Up to 50 handles from a list or from text (one per line, or separated by commas or spaces). Duplicates are dropped. */
export function cleanMembers(x: unknown): string[] {
  const parts = Array.isArray(x) ? x : typeof x === "string" ? x.split(/[\s,;]+/) : [];
  const out: string[] = [];
  for (const p of parts) {
    const h = cleanHandle(p);
    if (h && !out.includes(h)) out.push(h);
    if (out.length === MEMBERS_MAX) break;
  }
  return out;
}

/** Parts of the text that are not GitHub handles, so the lead can fix them. */
export function rejectedMembers(text: string): string[] {
  return text.split(/[\s,;]+/).filter((p) => p.trim() && !cleanHandle(p));
}

export interface Roster {
  /** True when the lead listed direct reports. */
  active: boolean;
  /** Direct reports with at least one loaded profile. */
  shared: string[];
  /** Direct reports with no loaded profile yet. */
  waiting: string[];
  /** Profiles from people who are neither the lead nor on the list. Only filled when the list is active. */
  outside: Response[];
  /** Profiles with no handle: they can't be matched to the list, so they are neither in nor out. */
  noHandle: Response[];
  /** Ids of the lead's own profiles. */
  leadIds: Set<string>;
}

export function roster(records: Response[], s: Pick<HubSettings, "lead" | "members" | "handleSuffix">): Roster {
  const key = (h: string | undefined) => handleKey(h, s.handleSuffix);
  const lead = key(s.lead);
  // The lead is never one of their own reports, even when their handle is on the list.
  const members = new Map(s.members.map((m) => [key(m), m] as const).filter(([k]) => k !== lead));
  const have = new Set(records.map((r) => key(r.handle)).filter(Boolean));
  const leadIds = new Set(lead ? records.filter((r) => key(r.handle) === lead).map((r) => r.id) : []);
  const active = members.size > 0;
  return {
    active,
    shared: [...members].filter(([k]) => have.has(k)).map(([, m]) => m),
    waiting: [...members].filter(([k]) => !have.has(k)).map(([, m]) => m),
    outside: active ? records.filter((r) => key(r.handle) && !leadIds.has(r.id) && !members.has(key(r.handle))) : [],
    noHandle: active ? records.filter((r) => !key(r.handle)) : [],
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
  return !!lead && s.members.some((m) => handleKey(m, s.handleSuffix) === lead);
}

/** True when "Add to Circle" can add one more handle. Counts the saved list as is, the lead's handle included when it is on it (PR #21 review). */
export function hasRoom(members: string[]): boolean {
  return cleanMembers(members).length < MEMBERS_MAX;
}

/** Adds one handle to the list, if there is room. */
export function addMember(members: string[], handle: string | undefined): string[] {
  return cleanMembers([...members, handle ?? ""]);
}
