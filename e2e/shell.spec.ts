import { expect, test } from "@playwright/test";
import { openDemo, openSettings, openFilesAndData } from "./demo";
import { a11yIssues } from "./a11y";


test("the footer links to the maintainer's site in new tabs, and no link leads into the private repo (beta)", async ({ page }) => {
  await page.goto("/#/files");
  await openDemo(page);
  const nav = page.getByRole("navigation", { name: "About this site" });
  await expect(nav.getByRole("link", { name: /Source on GitHub/ })).toHaveCount(0);
  await expect(nav.getByRole("link", { name: /mohamedsahbi\.com/ })).toHaveAttribute("href", "https://mohamedsahbi.com");
  await expect(nav.getByText(/^Version \d+\.\d+\.\d+$/)).toBeVisible();
  await expect(nav.locator('a[href*="github.com/MohamedSahbi"]')).toHaveCount(0);
  for (const link of await nav.getByRole("link").all()) {
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    await expect(link).toContainText("(opens in a new tab)");
  }
});

for (const scheme of ["light", "dark"] as const) {
  test(`System follows the OS (${scheme}) and the page has no moderate, serious or critical accessibility issues`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/#/files");
    await openDemo(page);
    await expect(page.getByRole("combobox", { name: "Theme" })).toContainText("System");
    await expect(page.locator("html")).toHaveClass(scheme === "dark" ? /\bdark\b/ : /^(?!.*\bdark\b).*$/);
    expect(await a11yIssues(page)).toEqual([]);
  });
}

test("choosing Light or Dark overrides the OS, is kept after a reload, and Forget me clears it", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/#/files");
  await openDemo(page);
  const theme = page.getByRole("combobox", { name: "Theme" });
  await theme.click();
  await page.getByRole("option", { name: "Light" }).click();
  await expect(page.locator("html")).toHaveClass(/\blight\b/);
  await expect(page.getByRole("listbox")).toBeHidden();
  expect(await a11yIssues(page)).toEqual([]);

  await page.reload();
  await expect(page.locator("html")).toHaveClass(/\blight\b/);
  await expect(theme).toContainText("Light");

  await openDemo(page);
  await theme.click();
  await page.getByRole("option", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await expect(page.getByRole("listbox")).toBeHidden();
  await openFilesAndData(page);
  expect(await a11yIssues(page)).toEqual([]);

  await openSettings(page);
  await page.getByRole("button", { name: "Forget me on this device" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Forget me" }).click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("cvh:theme"))).toBeNull();
});

test("a saved Dark theme is set before the app code runs, so it never flashes light (PR #25 review)", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() => localStorage.setItem("cvh:theme", "dark"));
  // Hold the app back: only the small theme script can have set the class.
  await page.route(/\/assets\/index-[^/]+\.js$/, (route) => route.abort());
  await page.goto("/#/files");
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await expect(page.locator("#root")).toBeEmpty();
});
