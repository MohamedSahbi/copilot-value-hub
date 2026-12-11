import { expect, type Page } from "@playwright/test";

/** Waits until today's views have drawn: the tabs, or the landing page when nothing is loaded. An invite opens via a redirect. */
async function settled(page: Page) {
  await expect(page.getByRole("tab", { name: "Team board" }).or(page.getByRole("button", { name: "Try the demo" })).first()).toBeVisible();
}

/**
 * Loads the demo's invented teams and people. The app starts empty, so tests that need a filled board call this
 * after opening the page. It works from the landing page and from an invite (the empty Team board offers the demo too),
 * and returns to the tab that was open.
 */
export async function openDemo(page: Page) {
  await settled(page);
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
  await settled(page);
  const open = (await page.getByRole("tab").count()) ? await page.getByRole("tab", { selected: true }).textContent() : null;
  if (open) await page.getByRole("tab", { name: "Files & data" }).click();
  await page.locator('input[type="file"]').first().setInputFiles("test-data/landing-and-demo/sample-profiles-only.json");
  await expect(page.getByRole("heading", { name: /^Profiles/ })).toContainText("(20)");
  if (open && open !== "Files & data") await page.getByRole("tab", { name: open, exact: true }).click();
}

/**
 * Sets "Hide teams with fewer than N people" to 1 in Settings, so every team shows on its own (ADR-0044). For tests
 * about something else that load teams under 5 people, such as Team Heron (3) or the demo's Tools Connectivity (3).
 * Works from any tab and returns to it.
 */
export async function showEveryTeam(page: Page) {
  const open = await page.getByRole("tab", { selected: true }).textContent();
  await page.getByRole("tab", { name: "Settings" }).click();
  await page.getByRole("combobox", { name: /^Hide teams with fewer than/ }).click();
  await page.getByRole("option", { name: /^1 \(show every team/ }).click();
  await expect(page.getByRole("combobox", { name: "Show every team" })).toBeVisible();
  if (open && open !== "Settings") await page.getByRole("tab", { name: open, exact: true }).click();
}

/**
 * "Costs per team" is off by default since B3a (ADR-0040). Tests of the cost inputs and charts on today's views
 * start with it on, as a lead who turned it on in Settings would, unless the test saved other settings first.
 */
export async function costsOn(page: Page) {
  await page.addInitScript(() => {
    if (!localStorage.getItem("cvh:settings")) localStorage.setItem("cvh:settings", JSON.stringify({ costs: true }));
  });
}

/** Opens "Save team pack" and saves the pack the lead keeps (decision 205). Wrap in `Promise.all` with the download event. */
export async function saveKeptPack(page: Page) {
  await page.getByRole("button", { name: "Save team pack" }).click();
  await page.getByRole("dialog", { name: "Save team pack" }).getByRole("button", { name: "Save pack to keep" }).click();
}

/**
 * Opens an invite link (`circle=…&view=…`) as a lead testing today's views would: the invite opens `/me` (B5a PR 2)
 * and sets the Circle; then `/explore` opens on the Team board. `query` is the part after `#/?`.
 */
export async function inviteToExplore(page: Page, query: string) {
  await page.goto(`/#/?${query}`);
  await expect(page.getByRole("heading", { level: 1, name: "Where am I with AI?" })).toBeVisible();
  await page.evaluate(() => { location.hash = "#/explore"; });
  const tabs = page.getByRole("tab", { name: "Team board" });
  const circle = page.getByRole("button", { name: "Open your Circle" });
  await expect(tabs.or(circle).first()).toBeVisible();
  if (await circle.isVisible()) await circle.click();
  await page.getByRole("tab", { name: "Team board" }).click();
}
