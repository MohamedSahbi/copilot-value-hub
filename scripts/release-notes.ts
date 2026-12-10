/**
 * Checks the two things a user-facing PR owes the release notes (AGENTS.md, "What's new"):
 * - its title becomes one line of CHANGELOG.md, so it stays short;
 * - it keeps "Coming next" (src/data/roadmap.ts) current, or says why nothing there changes.
 * Only `feat` and `fix` titles reach the changelog, so other types pass. Pure function; CI entry point is check-release-notes.ts.
 */

export const MAX_TITLE = 90;
export const ROADMAP_FILE = "src/data/roadmap.ts";

/** "No roadmap change: <reason>", with optional list marker, bold or quote, like "No test data:". */
const NO_ROADMAP = /^(?:>\s*)?(?:[-*]\s*)?(?:\*\*|__)?no roadmap change(?::(?:\*\*|__)?|(?:\*\*|__):)\s*(.*)$/im;

/** A user-facing title: `feat:`, `fix(scope):`, `feat!:` and so on. */
const USER_FACING = /^(feat|fix)(\([^)]*\))?!?:/;

export type NotesCheck = { ok: true; skipped?: boolean } | { ok: false; reasons: string[] };

export function checkReleaseNotes(title: string, body: string | null | undefined, files: string[]): NotesCheck {
  if (!USER_FACING.test(title)) return { ok: true, skipped: true };
  const reasons: string[] = [];
  if (title.length > MAX_TITLE)
    reasons.push(`The title is ${title.length} characters; keep it to ${MAX_TITLE}. It becomes one line in What's new, so name the main change and leave details to the body.`);
  const text = (body ?? "").replace(/<!--[\s\S]*?-->/g, "");
  const reason = NO_ROADMAP.exec(text)?.[1] ?? "";
  const explained = /[\p{L}\p{N}]/u.test(reason.replace(/<[^>]*>/g, ""));
  if (!files.includes(ROADMAP_FILE) && !explained)
    reasons.push(`Update "Coming next" in ${ROADMAP_FILE} (remove what this PR ships, add or move what it starts or plans), or add a "No roadmap change: <reason>" line.`);
  return reasons.length ? { ok: false, reasons } : { ok: true };
}
