import { expect, type Page } from "@playwright/test";

/**
 * Loads the demo's invented teams and people. The app starts empty, so tests that need a filled board call this
 * after opening the page. It works from the landing page and from an invite (the empty Team board offers the demo too),
 * and returns to the tab that was open.
 */
export async function openDemo(page: Page) {
  const tabs = page.getByRole("tab");
  const open = (await tabs.count()) ? await page.getByRole("tab", { selected: true }).textContent() : null;
  if (open) await page.getByRole("tab", { name: "Team board" }).click();
  await page.getByRole("button", { name: "Try the demo" }).click();
  await expect(page.getByRole("region", { name: "Demo" })).toBeVisible();
  if (open && open !== "Team board") await page.getByRole("tab", { name: open, exact: true }).click();
}

/**
 * Loads only the demo's people, as a team pack, without the demo's usage export and costs. For tests that check
 * what the board and Investment say when those are missing. Works from the landing page and from any tab.
 */
export async function openSampleProfiles(page: Page) {
  const open = (await page.getByRole("tab").count()) ? await page.getByRole("tab", { selected: true }).textContent() : null;
  if (open) await page.getByRole("tab", { name: "Files & data" }).click();
  await page.locator('input[type="file"]').first().setInputFiles("test-data/landing-and-demo/sample-profiles-only.json");
  await expect(page.getByRole("heading", { name: /^Profiles/ })).toContainText("(16)");
  if (open && open !== "Files & data") await page.getByRole("tab", { name: open, exact: true }).click();
}
