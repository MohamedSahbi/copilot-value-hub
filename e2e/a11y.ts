import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** The WCAG 2.1 A and AA rules every page is checked against (ADR-0026). */
export const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

/**
 * Runs axe on the page, or only inside `include`, and returns the moderate, serious and critical issues as short
 * lines, so `expect(await a11yIssues(page)).toEqual([])` prints what is wrong when it fails.
 */
export async function a11yIssues(page: Page, include?: string) {
  // The page fades in (app-shell): checked mid-fade, text looks faint and fails colour contrast at random.
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running" || a.effect?.getTiming().iterations === Infinity));
  let builder = new AxeBuilder({ page }).withTags(WCAG);
  if (include) builder = builder.include(include);
  const { violations } = await builder.analyze();
  return violations
    .filter((v) => v.impact === "moderate" || v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.id}: ${v.help} (${v.nodes.length}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(", ")})`);
}

/** Fails the test with the list of issues when the page, or the part inside `include`, has any. */
export async function expectNoA11yIssues(page: Page, include?: string) {
  expect(await a11yIssues(page, include)).toEqual([]);
}
