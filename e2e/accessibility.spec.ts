import { expect, test } from "@playwright/test";
import { a11yIssues } from "./a11y";

// Every page, empty and with the demo, in light and dark: no moderate, serious or critical accessibility issues.
// One place for the check, so a new board only needs a line in PAGES.
const PAGES = [
  { name: "Start", path: "/" },
  { name: "/me", path: "/#/me" },
  { name: "/team", path: "/#/team" },
  { name: "/value", path: "/#/value" },
  { name: "/project", path: "/#/project" },
  { name: "Reference", path: "/#/reference" },
  { name: "What's new", path: "/#/whats-new" },
  { name: "Explore", path: "/#/explore" },
];

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
});

for (const scheme of ["light", "dark"] as const) {
  for (const { name, path } of PAGES) {
    test(`${name} (${scheme}) has no accessibility issues, empty and with the demo`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(path);
      await expect(page.getByRole("main")).toBeVisible();
      expect(await a11yIssues(page), "empty").toEqual([]);
      const demo = page.getByRole("button", { name: "Try the demo" }).first();
      if (await demo.isVisible()) {
        await demo.click();
        await expect(page.getByRole("button", { name: "Try the demo" })).toHaveCount(0);
        expect(await a11yIssues(page), "with the demo").toEqual([]);
      }
    });
  }
}
