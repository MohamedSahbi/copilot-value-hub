/**
 * Checks that a pull request says how to test it (AGENTS.md, PR #24 review):
 * either a filled "How to test" section, or a "No test data: <reason>" line.
 * Pure function, so it has unit tests; the CI entry point is check-pr-body.ts.
 */

/** Lines that do not count as steps: a bare "No test data:", the placeholder test-data path, empty list items. */
const PLACEHOLDER = [/^(?:[-*]\s*)?no test data:\s*$/i, /^test data:\s*`?test-data\/(…|\.\.\.)\/?`?\s*$/i, /^\d+\.\s*$/, /^[-*]\s*$/];

export type BodyCheck = { ok: true; how: "steps" | "no-test-data" } | { ok: false; reason: string };

export function checkPrBody(body: string | null | undefined): BodyCheck {
  const text = (body ?? "").replace(/<!--[\s\S]*?-->/g, "").replace(/\r\n/g, "\n");
  const lines = text.split("\n").map((l) => l.trim());

  if (lines.some((l) => /^(?:[-*]\s*)?no test data:\s*\S/i.test(l))) return { ok: true, how: "no-test-data" };

  const start = lines.findIndex((l) => /^#{1,6}\s*how to test\b/i.test(l));
  if (start === -1) return { ok: false, reason: 'Add a "How to test" section with steps, or a "No test data: <reason>" line.' };
  const end = lines.findIndex((l, i) => i > start && /^#{1,6}\s/.test(l));
  const section = lines.slice(start + 1, end === -1 ? undefined : end);
  const filled = section.filter((l) => l && !PLACEHOLDER.some((p) => p.test(l)));
  if (filled.length === 0) return { ok: false, reason: 'The "How to test" section is still the empty template: add the steps, or write "No test data: <reason>".' };
  return { ok: true, how: "steps" };
}
