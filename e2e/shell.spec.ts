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

test("the footer links to the source, the maintainer's site and this version's release, in new tabs", async ({ page }) => {
  await page.goto("/#/explore");
  await openDemo(page);
  const nav = page.getByRole("navigation", { name: "About this site" });
  await expect(nav.getByRole("link", { name: /Source on GitHub/ })).toHaveAttribute("href", "https://github.com/MohamedSahbi/copilot-value-hub");
  await expect(nav.getByRole("link", { name: /mohamedsahbi\.com/ })).toHaveAttribute("href", "https://mohamedsahbi.com");
  const version = nav.getByRole("link", { name: /Version \d+\.\d+\.\d+/ });
  await expect(version).toHaveAttribute("href", /\/releases\/tag\/v\d+\.\d+\.\d+/);
  for (const link of await nav.getByRole("link").all()) {
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    await expect(link).toContainText("(opens in a new tab)");
  }
});

for (const scheme of ["light", "dark"] as const) {
  test(`System follows the OS (${scheme}) and the page has no moderate, serious or critical accessibility issues`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/#/explore");
    await openDemo(page);
    await expect(page.getByRole("combobox", { name: "Theme" })).toContainText("System");
    await expect(page.locator("html")).toHaveClass(scheme === "dark" ? /\bdark\b/ : /^(?!.*\bdark\b).*$/);
    expect(await serious(page)).toEqual([]);
  });
}

test("choosing Light or Dark overrides the OS, is kept after a reload, and Forget me clears it", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/#/explore");
  await openDemo(page);
  const theme = page.getByRole("combobox", { name: "Theme" });
  await theme.click();
  await page.getByRole("option", { name: "Light" }).click();
  await expect(page.locator("html")).toHaveClass(/\blight\b/);
  await expect(page.getByRole("listbox")).toBeHidden();
  expect(await serious(page)).toEqual([]);

  await page.reload();
  await expect(page.locator("html")).toHaveClass(/\blight\b/);
  await expect(theme).toContainText("Light");

  await openDemo(page);
  await theme.click();
  await page.getByRole("option", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await expect(page.getByRole("listbox")).toBeHidden();
  await page.getByRole("tab", { name: "Investment" }).click();
  await expect(page.getByRole("tabpanel")).toBeVisible();
  expect(await serious(page)).toEqual([]);

  await page.getByRole("tab", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Forget me on this device" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Forget me" }).click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("cvh:theme"))).toBeNull();
});

test("a saved Dark theme is set before the app code runs, so it never flashes light (PR #25 review)", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() => localStorage.setItem("cvh:theme", "dark"));
  // Hold the app back: only the small theme script can have set the class.
  await page.route(/\/assets\/index-[^/]+\.js$/, (route) => route.abort());
  await page.goto("/#/explore");
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await expect(page.locator("#root")).toBeEmpty();
});
