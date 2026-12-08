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

/** What one file added, for example "3 profiles, usage for 2 users, costs". */
export function describeAdded(p: { profiles?: number; users?: number; costs?: boolean; settings?: boolean }): string {
  const parts = [
    p.profiles ? plural(p.profiles, "profile") : "",
    p.users ? `usage for ${plural(p.users, "user")}` : "",
    p.costs ? "costs" : "",
    p.settings ? "Circle settings" : "",
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : "nothing new";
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
