import { expect, test, type Page } from "@playwright/test";
import { a11yIssues } from "./a11y";

// Every page, empty and with the demo, in light and dark: no moderate, serious or critical accessibility issues.
// One place for the check, so a new board only needs a line in PAGES. `demo`: the empty page offers "Try the demo".
const PAGES = [
  { name: "Start", demo: true, path: "/" },
  { name: "/me", demo: true, path: "/#/me" },
  { name: "/team", demo: true, path: "/#/team" },
  { name: "/value", demo: true, path: "/#/value" },
  { name: "/project", demo: true, path: "/#/project" },
  { name: "Reference", demo: false, path: "/#/reference" },
  { name: "What's new", demo: false, path: "/#/whats-new" },
  { name: "Explore", demo: true, path: "/#/explore" },
];

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
});

for (const scheme of ["light", "dark"] as const) {
  for (const { name, path, demo: offersDemo } of PAGES) {
    test(`${name} (${scheme}) has no accessibility issues, empty and with the demo`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(path);
      await expect(page.getByRole("main")).toBeVisible();
      expect(await a11yIssues(page), "empty").toEqual([]);
      const demo = page.getByRole("button", { name: "Try the demo" }).first();
      if (!offersDemo) {
        await expect(demo).toBeHidden();
        return;
      }
      await demo.click();
      await expect(page.getByRole("button", { name: "Try the demo" })).toHaveCount(0);
      expect(await a11yIssues(page), "with the demo").toEqual([]);
    });
  }
}

// At phone size (Pixel 7's 412 px width, in Chromium; the phone project runs only the journeys), every page, empty and with the demo, light only: the layout changes, the colours don't.
// The page must not scroll sideways either: axe doesn't catch it, and a wide card can cover a button (Q2, F1).
const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
test.describe("at phone size", () => {
  test.use({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });
  for (const { name, path, demo: offersDemo } of PAGES) {
    test(`${name} has no accessibility issues and no sideways scroll at phone size, empty and with the demo`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole("main")).toBeVisible();
      expect(await a11yIssues(page), "empty").toEqual([]);
      expect(await sideways(page), "empty: px of sideways scroll").toBe(0);
      if (!offersDemo) return;
      await page.getByRole("button", { name: "Try the demo" }).first().click();
      await expect(page.getByRole("button", { name: "Try the demo" })).toHaveCount(0);
      expect(await a11yIssues(page), "with the demo").toEqual([]);
      expect(await sideways(page), "with the demo: px of sideways scroll").toBe(0);
    });
  }
});

// What only shows after a click: the Settings and Files & data tabs with the demo, and two dialogs ("Before you read
// this board" with the demo; "Save team pack" with a team pack loaded, since the demo can't be saved). A dialog is
// checked on its own (`[role="dialog"]`): the page behind it is checked above, and is inert while it is open.
for (const scheme of ["light", "dark"] as const) {
  test(`Settings, Files & data and the board guide (${scheme}) have no accessibility issues`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/#/explore");
    await page.getByRole("button", { name: "Try the demo" }).first().click();
    for (const tab of ["Settings", "Files & data"]) {
      await page.getByRole("tab", { name: tab, exact: true }).click();
      await expect(page.getByRole("tab", { name: tab, exact: true })).toHaveAttribute("aria-selected", "true");
      expect(await a11yIssues(page), tab).toEqual([]);
    }
    await page.getByRole("tab", { name: "Team board" }).click();
    await page.getByRole("button", { name: "Before you read this board" }).click();
    const guide = page.getByRole("dialog", { name: "Before you read this board" });
    await expect(guide).toBeVisible();
    expect(await a11yIssues(page, '[role="dialog"]'), "Before you read this board").toEqual([]);
  });

  test(`Save team pack dialog (${scheme}) has no accessibility issues`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/#/explore");
    await page.locator('input[type="file"]').first().setInputFiles("test-data/adapter-layer/team-pack-osprey-profiles.json");
    await page.getByRole("tab", { name: "Files & data" }).click();
    await expect(page.getByRole("heading", { name: /^Profiles/ })).toContainText("(5)");
    await page.getByRole("button", { name: "Save team pack" }).click();
    const save = page.getByRole("dialog", { name: "Save team pack" });
    await expect(save).toBeVisible();
    expect(await a11yIssues(page, '[role="dialog"]'), "Save team pack").toEqual([]);
  });
}
