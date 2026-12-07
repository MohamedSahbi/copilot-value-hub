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
