import { expect, type Page } from "@playwright/test";

/** Waits until the page has drawn: its heading, or a "Try the demo" button. An invite opens via a redirect. */
async function settled(page: Page) {
  await expect(page.getByRole("heading", { level: 1 }).or(page.getByRole("button", { name: "Try the demo" })).first()).toBeVisible();
}

/** Goes to a page by the address hash only, so what is loaded stays, and waits until it has drawn. */
export async function goHash(page: Page, hash: string) {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await settled(page);
}

/**
 * Loads the demo's invented teams and people. The app starts empty, so tests that need a filled board call this
 * after opening the page. It takes the demo from `/team` (the board that offers it when empty), then returns to the
 * page that was open. Everything stays in memory: only the address hash changes.
 */
export async function openDemo(page: Page) {
  await settled(page);
  const hash = await page.evaluate(() => location.hash);
  if (!/^#\/team\b/.test(hash)) await goHash(page, "#/team");
  await page.getByRole("button", { name: "Try the demo" }).first().click();
  await expect(page.getByRole("region", { name: "Demo" })).toBeVisible();
  if (!/^#\/team\b/.test(hash)) {
    await goHash(page, hash || "#/");
    // The app moves focus to the new page's heading once it draws (`app-shell.tsx`): wait for that,
    // so a test that then moves focus itself (the skip link) isn't overtaken by it.
    await expect.poll(() => page.evaluate(() => {
      const main = document.getElementById("work");
      const active = document.activeElement;
      return !!main && !!active && active !== main && main.contains(active);
    })).toBe(true);
  }
}

/**
 * Loads only the demo's people, as a team pack, without the demo's usage export and costs. For tests that check
 * what the boards say when those are missing. Works from any page and returns to it.
 */
export async function openSampleProfiles(page: Page) {
  await settled(page);
  const hash = await page.evaluate(() => location.hash);
  if (!/^#\/files\b/.test(hash)) await goHash(page, "#/files");
  await page.locator('input[type="file"]').first().setInputFiles("test-data/landing-and-demo/sample-profiles-only.json");
  await openFileSection(page, "Profiles");
  await expect(page.getByRole("heading", { name: /^Profiles/ })).toContainText("(20)");
  if (!/^#\/files\b/.test(hash)) await goHash(page, hash || "#/");
}

/**
 * Sets "Hide teams with fewer than N people" to 1 in Settings, so every team shows on its own (ADR-0044). For tests
 * about something else that load teams under 5 people, such as Team Heron (3) or the demo's Tools Connectivity (3).
 * Works from any page and returns to it.
 */
export async function showEveryTeam(page: Page) {
  const hash = await page.evaluate(() => location.hash);
  if (!/^#\/settings\b/.test(hash)) await goHash(page, "#/settings");
  await page.getByRole("combobox", { name: /^Hide teams with fewer than/ }).click();
  await page.getByRole("option", { name: /^1 \(show every team/ }).click();
  await expect(page.getByRole("combobox", { name: "Show every team" })).toBeVisible();
  if (!/^#\/settings\b/.test(hash)) await goHash(page, hash || "#/");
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
 * Opens an invite link (`circle=…&view=…`) as a lead would: the invite opens `/me` (B5a PR 2) and sets the Circle;
 * then Files & data opens. `query` is the part after `#/?`.
 */
export async function inviteToFiles(page: Page, query: string) {
  await page.goto(`/#/?${query}`);
  await expect(page.getByRole("heading", { level: 1, name: "Where am I with AI?" })).toBeVisible();
  await goHash(page, "#/files");
  await expect(page.getByRole("heading", { level: 1, name: "Files & data" })).toBeVisible();
}

/**
 * Opens the costs on `/value` (B5b: they left Investment): the cost form under the cost card, with "Costs per team" on.
 * In-app navigation, so what is loaded stays.
 */
export async function openCostForm(page: Page) {
  await page.getByRole("navigation", { name: "Boards" }).getByRole("link", { name: "Value", exact: true }).click();
  await expect(page.getByTestId("cost-form")).toBeVisible();
  await openCostTeams(page);
}

/** With several teams, each team's boxes fold under one line (decision 226): open every folded team. */
export async function openCostTeams(page: Page) {
  const teams = page.getByTestId("cost-team");
  for (let i = 0; i < await teams.count(); i++) {
    const team = teams.nth(i);
    if (!(await team.evaluate((d: HTMLDetailsElement) => d.open))) await team.locator("summary").click();
  }
}

/** Opens Files & data or Settings from a board, by the board's own link in its bottom row, keeping what is loaded. */
export async function openPageFromBoard(page: Page, name: "Files & data" | "Settings") {
  await page.getByRole("navigation", { name: "More" }).getByRole("link", { name, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
}

/** The kinds of file in Files & data's side list (decision 227). */
export type FileSectionName = "All files" | "Profiles" | "Usage export" | "AI Fluency" | "Delivery data" | "Repository report" | "Split per team";

/** Opens one kind of file in Files & data's side list. */
export async function openFileSection(page: Page, name: FileSectionName) {
  const tab = page.getByRole("tablist", { name: "Kinds of file" }).getByRole("tab", { name: new RegExp(`^${name}`) });
  await tab.click();
  await expect(tab).toHaveAttribute("aria-selected", "true");
}

/** Opens Files & data from anywhere, by the address hash only, so what is loaded stays; then one kind of file, if named. */
export async function openFilesAndData(page: Page, section?: FileSectionName) {
  if (!/^#\/files\b/.test(await page.evaluate(() => location.hash))) await goHash(page, "#/files");
  await expect(page.getByRole("heading", { level: 1, name: "Files & data" })).toBeVisible();
  if (section) await openFileSection(page, section);
}

/** Opens Settings from anywhere, by the address hash only, so what is loaded stays. */
export async function openSettings(page: Page) {
  if (!/^#\/settings\b/.test(await page.evaluate(() => location.hash))) await goHash(page, "#/settings");
  await expect(page.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible();
}
