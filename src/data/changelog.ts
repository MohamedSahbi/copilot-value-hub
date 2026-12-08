// The release history shown on "What's new", read from CHANGELOG.md at build time. release-please writes that file
// from the squash-merged PR titles (ADR-0030), so there is one list only and nothing to keep in sync by hand.
// Everything here is plain text: links are reduced to their words and PR numbers, never rendered as HTML (ADR-0028).

/** How a change is shown. A `feat: remove …` title or a revert counts as Removed. */
export type ChangeKind = "added" | "improved" | "fixed" | "removed" | "changed" | "other";

export interface Change {
  kind: ChangeKind;
  text: string;
  /** The PR (or issue) number the change came from, when the changelog names one. */
  pr?: number;
}

export interface Release {
  version: string;
  /** YYYY-MM-DD, as release-please writes it. */
  date?: string;
  changes: Change[];
}

export const KIND_LABELS: Record<ChangeKind, string> = {
  added: "Added",
  improved: "Improved",
  fixed: "Fixed",
  removed: "Removed",
  changed: "Changed",
  other: "Other",
};
/** The order the groups are shown in, within a release. */
export const KIND_ORDER: ChangeKind[] = ["added", "improved", "changed", "removed", "fixed", "other"];

const SECTIONS: Record<string, ChangeKind> = {
  features: "added",
  "performance improvements": "improved",
  "bug fixes": "fixed",
  reverts: "removed",
  "breaking changes": "changed",
};

const REMOVAL = /^(remove|removes|removed|drop|drops|dropped)\b/i;

/** `## [0.1.1](url) (2026-12-07)` or `## 0.1.0 (2026-12-07)`. */
const RELEASE = /^##\s+\[?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)\]?(?:\([^)]*\))?(?:\s+\((\d{4}-\d{2}-\d{2})\))?\s*$/;

/** Markdown in a changelog line, reduced to plain words. */
export function plainText(md: string): string {
  return md
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/[`*_]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function toChange(section: ChangeKind, line: string): Change | null {
  // The PR number release-please adds: ([#28](…/issues/28)). Then the commit link: ([f2dab3c](…)).
  const pr = /\(\[#(\d+)\]\([^)]*\)\)/.exec(line);
  const body = line
    .replace(/\s*\(\[#\d+\]\([^)]*\)\)/g, "")
    .replace(/\s*\(\[[0-9a-f]{7,40}\]\([^)]*\)\)/gi, "")
    .replace(/,\s*closes\s+.*$/i, "");
  // `**scope:** text` keeps only the text: scopes are for developers. A revert reads `"feat: …"`: keep only the words.
  let text = plainText(body.replace(/^\*\*[^*]+:\*\*\s+/, ""));
  if (section === "removed") text = text.replace(/^"(.*)"$/, "$1").replace(/^[a-z]+(?:\([\w-]+\))?!?:\s+/, "");
  if (!text) return null;
  const kind: ChangeKind = (section === "added" || section === "changed") && REMOVAL.test(text) ? "removed" : section;
  const words = text.charAt(0).toUpperCase() + text.slice(1);
  return pr ? { kind, text: words, pr: Number(pr[1]) } : { kind, text: words };
}

/** Reads a release-please CHANGELOG.md. Lines it does not understand are skipped, never shown raw. */
export function parseChangelog(md: string): Release[] {
  const releases: Release[] = [];
  let current: Release | undefined;
  let section: ChangeKind = "other";
  for (const raw of md.split(/\r?\n/)) {
    const line = raw.trimEnd();
    const rel = RELEASE.exec(line);
    if (rel) {
      current = rel[2] ? { version: rel[1], date: rel[2], changes: [] } : { version: rel[1], changes: [] };
      releases.push(current);
      section = "other";
      continue;
    }
    if (!current) continue;
    const head = /^###\s+(.*)$/.exec(line);
    if (head) {
      const name = plainText(head[1]).replace(/^[^A-Za-z]+/, "").toLowerCase();
      section = SECTIONS[name] ?? "other";
      continue;
    }
    const item = /^[*-]\s+(.*)$/.exec(line);
    if (item) {
      const change = toChange(section, item[1]);
      // A breaking change is listed twice: under BREAKING CHANGES and under its own type. Keep the first.
      if (!change) continue;
      // Matched by PR number; by its words only when one of the two has no PR link (two PRs can share a title).
      const twice = (c: Change) => (c.pr !== undefined && change.pr !== undefined ? c.pr === change.pr : c.text.toLowerCase() === change.text.toLowerCase());
      const kept = current.changes.find(twice);
      if (!kept) current.changes.push(change);
      else if (kept.pr === undefined && change.pr !== undefined) kept.pr = change.pr;
    }
  }
  return releases;
}

/** A release's changes in display order, grouped by kind. Empty groups are left out. */
export function groupChanges(changes: Change[]): { kind: ChangeKind; label: string; items: Change[] }[] {
  return KIND_ORDER.map((kind) => ({ kind, label: KIND_LABELS[kind], items: changes.filter((c) => c.kind === kind) })).filter((g) => g.items.length > 0);
}
