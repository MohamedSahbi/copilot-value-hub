import { expect, test } from "@playwright/test";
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
