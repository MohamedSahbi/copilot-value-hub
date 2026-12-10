// "Load my files" on "Where am I with AI?" (decision 183): one folder in, each file sorted by what is inside it,
// never by its name. The kit's gather-my-files.mjs uses the same rules to pick what it copies.
import { MAX_FILE_MB, MAX_USAGE_MB } from "@/data/usage";

export type MyFileKind = "profile" | "teampack" | "fluency" | "usage";

/** What a file is, from its text: our profile file or team pack, an AI Fluency command export, or a usage export (NDJSON). */
export function kindOfText(text: string): MyFileKind | null {
  const t = text.replace(/^\uFEFF/, "").trimStart();
  if (!t.startsWith("{")) return null;
  let json: unknown;
  try { json = JSON.parse(t); } catch { json = undefined; }
  if (json && typeof json === "object" && !Array.isArray(json)) {
    const o = json as Record<string, unknown>;
    const schema = typeof o.schema === "string" ? o.schema : "";
    if (/^cvh\.profile\/\d/.test(schema)) return "profile";
    if (/^cvh\.teampack\/\d/.test(schema)) return "teampack";
    if (Array.isArray(o.categories) && o.categories.some((c) => !!c && typeof c === "object" && typeof (c as Record<string, unknown>).category === "string" && typeof (c as Record<string, unknown>).stage === "number")) return "fluency";
    return usageLine(o) ? "usage" : null;
  }
  // Not one JSON document: NDJSON has one object per line, and the first one tells.
  try { return usageLine(JSON.parse(t.split(/\r?\n/, 1)[0])) ? "usage" : null; } catch { return null; }
}

function usageLine(o: unknown): boolean {
  if (!o || typeof o !== "object" || Array.isArray(o)) return false;
  const r = o as Record<string, unknown>;
  const u = r.user;
  const login = r.user_login ?? r.login ?? (typeof u === "string" ? u : u && typeof u === "object" ? (u as Record<string, unknown>).login : undefined);
  return typeof login === "string" && login.length > 0 && typeof r.day === "string";
}

export interface SortedFiles {
  profiles: File[];
  fluency: File[];
  usage: File[];
  /** Names of files this page doesn't take: team packs, the delivery file, anything else. */
  teampacks: string[];
  other: string[];
}

/** The path inside the picked folder, when the browser gives one. */
const pathOf = (f: File) => (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;

/**
 * Sorts the files of one folder. Hidden files and folders (the kit's `.git-history`) are left out unread, and so is
 * anything that is not JSON, NDJSON or CSV. A large file is told by its first 64 KB, enough for one usage line.
 */
export async function sortMyFiles(files: readonly File[]): Promise<SortedFiles> {
  const out: SortedFiles = { profiles: [], fluency: [], usage: [], teampacks: [], other: [] };
  for (const f of files) {
    const path = pathOf(f);
    if (path.split("/").some((part) => part.startsWith("."))) continue;
    if (!/\.(json|ndjson|jsonl|csv)$/i.test(f.name)) continue;
    if (/\.csv$/i.test(f.name) || f.size > MAX_USAGE_MB * 1024 * 1024) { out.other.push(f.name); continue; }
    const big = f.size > MAX_FILE_MB * 1024 * 1024;
    let kind: MyFileKind | null = null;
    try { kind = kindOfText(await (big ? f.slice(0, 64 * 1024) : f).text()); } catch { kind = null; }
    if (big && kind !== "usage") kind = null;
    if (kind === "profile") out.profiles.push(f);
    else if (kind === "fluency") out.fluency.push(f);
    else if (kind === "usage") out.usage.push(f);
    else if (kind === "teampack") out.teampacks.push(f.name);
    else out.other.push(f.name);
  }
  return out;
}

/** "1 profile file", "2 AI Fluency files": a count with its noun. */
export function countOf(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}
