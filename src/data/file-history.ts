// The list of files loaded in this tab, so a lead knows which ones are already in (ADR-0022: memory only,
// never saved in the browser, never in a team pack or export, gone when the tab closes).

/** What happened to one file: all of it read, part of it left out, or nothing read. */
export type FileOutcome = "loaded" | "partly" | "not-loaded";

export interface FileEntry {
  id: string;
  name: string;
  bytes: number;
  /** When it was loaded, ISO time. */
  at: string;
  outcome: FileOutcome;
  /** What it added, or why it was not loaded, in plain words. */
  detail: string;
  /** Where it was loaded: Files & data (and the landing page), or Split metrics. */
  from: "files" | "split";
}

/** The most entries kept: older ones drop off, so a long session doesn't grow without end. */
export const MAX_FILE_ENTRIES = 100;

/** Newest first, capped at MAX_FILE_ENTRIES. */
export function addFileEntries(cur: readonly FileEntry[], add: readonly FileEntry[]): FileEntry[] {
  return [...[...add].reverse(), ...cur].slice(0, MAX_FILE_ENTRIES);
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** What one file added to the page. */
/** `notes`: what is worth knowing about what was read, for example where GitHub's phase differs from ours. */
export interface Added { profiles?: number; users?: number; repos?: number; costs?: boolean; settings?: boolean; /** An AI Fluency file, which goes to your own page. */ fluency?: boolean; notes?: readonly string[]; /** For example "delivery data for 2 teams, 8 weeks". */ delivery?: string }

/** What one file added, for example "3 profiles, usage for 2 users, costs". */
export function describeAdded(p: Added): string {
  const parts = [
    p.profiles ? plural(p.profiles, "profile") : "",
    p.users ? `usage for ${plural(p.users, "user")}` : "",
    p.repos ? `pull requests for ${plural(p.repos, "repository", "repositories")}` : "",
    p.costs ? "costs" : "",
    p.delivery ?? "",
    p.settings ? "Circle settings" : "",
    p.fluency ? "your AI Fluency file, for Where am I with AI?" : "",
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : "nothing new";
}

/**
 * Loaded, partly loaded or not loaded, with the words for the list. `reasons`: every problem or skipped part for
 * this file, without its name. A file that added nothing is "Not loaded", whatever the reason.
 */
export function outcomeFor(added: Added, reasons: readonly string[]): { outcome: FileOutcome; detail: string } {
  const what = describeAdded(added);
  const why = reasons.join("; ");
  if (what === "nothing new") return { outcome: "not-loaded", detail: why || "nothing to load" };
  const full = [what, ...(added.notes ?? [])].join("; ");
  return why ? { outcome: "partly", detail: `${full}; ${why}` } : { outcome: "loaded", detail: full };
}

/** A file size people can read: bytes, KB or MB. */
export function formatBytes(n: number): string {
  if (!Number.isFinite(n) || n < 0) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

let seq = 0;
export function fileEntry(file: { name: string; size: number }, outcome: FileOutcome, detail: string, from: FileEntry["from"] = "files", at = new Date()): FileEntry {
  seq += 1;
  return { id: `f-${at.getTime().toString(36)}-${seq}`, name: file.name, bytes: file.size, at: at.toISOString(), outcome, detail, from };
}
