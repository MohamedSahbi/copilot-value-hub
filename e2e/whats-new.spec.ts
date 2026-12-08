import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { openDemo } from "./demo";

async function serious(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  return violations.filter((v) => v.impact === "moderate" || v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.help} (${v.nodes.length})`);
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
});

test("What's new opens from the footer in a new tab, and the app's tab keeps what is loaded", async ({ page, context }) => {
  await page.goto("/#/explore");
  await openDemo(page);
  const nav = page.getByRole("navigation", { name: "About this site" });
  const link = nav.getByRole("link", { name: /What's new/ });
  await expect(link).toHaveAttribute("target", "_blank");
  const [tab] = await Promise.all([context.waitForEvent("page"), link.click()]);
  await tab.waitForLoadState();
  await expect(tab.getByRole("heading", { level: 1, name: "What's new" })).toBeVisible();
  // On the page itself, the footer marks it as the current page instead of opening another copy.
  const here = tab.getByRole("navigation", { name: "About this site" });
  await expect(here.getByRole("link", { name: /What's new/ })).toHaveCount(0);
  await expect(here.getByText("What's new")).toHaveAttribute("aria-current", "page");
  // The demo is still loaded in the first tab.
  await expect(page.getByRole("region", { name: "Demo" })).toBeVisible();
});

for (const scheme of ["light", "dark"] as const) {
  test(`What's new shows the release history, coming next and feedback, with no accessibility issues (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/#/whats-new");
    const history = page.getByRole("region", { name: "Release history" });
    await expect(history.getByRole("heading", { name: "Version 0.1.0" })).toBeVisible();
    await expect(history.getByRole("article").first().getByRole("heading", { name: "Added" })).toBeVisible();
    await expect(history.getByRole("link", { name: /^#\d+/ }).first()).toHaveAttribute("href", /\/pull\/\d+$/);
    const next = page.getByRole("region", { name: "Coming next" });
    // "Being built" shows only while something is in progress.
    for (const stage of ["Next", "Later"]) await expect(next.getByRole("heading", { name: new RegExp(`^${stage}`) })).toBeVisible();
    const feedback = page.getByRole("region", { name: "Send feedback" }).getByRole("link", { name: /Send feedback on GitHub/ });
    await expect(feedback).toHaveAttribute("href", /\/issues\/new\?template=feedback\.yml&labels=feedback&version=\d+\.\d+\.\d+$/);
    await expect(feedback).toHaveAttribute("target", "_blank");
    expect(await serious(page)).toEqual([]);
  });
}

test("on a phone, What's new fits the screen without sideways scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/#/whats-new");
  await expect(page.getByRole("heading", { level: 1, name: "What's new" })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
