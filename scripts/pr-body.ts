/**
 * Checks that a pull request says how to test it (AGENTS.md, PR #24 review):
 * either a filled "How to test" section, or a "No test data: <reason>" line.
 * Pure function, so it has unit tests; the CI entry point is check-pr-body.ts.
 */

/** "No test data:" with optional list marker, bold or quote around the label; the colon may sit inside or after the bold. */
const NO_TEST_DATA = /^(?:>\s*)?(?:[-*]\s*)?(?:\*\*|__)?no test data(?::(?:\*\*|__)?|(?:\*\*|__):)\s*(.*)$/i;

/** Lines that do not count as steps: any "Test data:" line (it names files, not what to do), empty list items and bare headings. */
const PLACEHOLDER = [
  /^(?:>\s*)?(?:[-*+]\s*)?(?:\*\*|__)?test data(?::(?:\*\*|__)?|(?:\*\*|__):)/i,
  /^\d+[.)]\s*$/,
  /^[-*+](?:\s*\[[ xX]?\])?\s*$/,
  /^#{1,6}$/,
];

/** A heading: one to six `#`, then a space or the end of the line (so "#33 …" is not one). */
const HEADING = /^#{1,6}(?:\s|$)/;

export type BodyCheck = { ok: true; how: "steps" | "no-test-data" } | { ok: false; reason: string };

/** A real reason: not empty, and not the template's `<reason>` placeholder. */
const realReason = (r: string) => /[\p{L}\p{N}]/u.test(r.replace(/<[^>]*>/g, ""));

export function checkPrBody(body: string | null | undefined): BodyCheck {
  const text = (body ?? "").replace(/<!--[\s\S]*?-->/g, "").replace(/\r\n/g, "\n");
  const lines = text.split("\n").map((l) => l.trim());

  const noData = lines.map((l) => NO_TEST_DATA.exec(l)).filter((m) => m !== null);
  if (noData.some((m) => realReason(m[1]))) return { ok: true, how: "no-test-data" };

  const start = lines.findIndex((l) => /^#{1,6}\s*how to test\b/i.test(l));
  if (start === -1) return { ok: false, reason: 'Add a "How to test" section with steps, or a "No test data: <reason>" line.' };
  // The section ends at the next heading of the same or a higher level; sub-headings stay inside it.
  const level = /^#+/.exec(lines[start])![0].length;
  const end = lines.findIndex((l, i) => i > start && HEADING.test(l) && /^#+/.exec(l)![0].length <= level);
  const section = lines.slice(start + 1, end === -1 ? undefined : end);
  const filled = section.filter((l) => l && !HEADING.test(l) && !NO_TEST_DATA.test(l) && !PLACEHOLDER.some((p) => p.test(l)));
  if (filled.length === 0) return { ok: false, reason: 'The "How to test" section is still the empty template: add the steps, or write "No test data: <reason>" with a real reason.' };
  return { ok: true, how: "steps" };
}
