import { expect, type Page } from "@playwright/test";

/** Waits until the page has drawn: `/explore`'s tabs, or a "Try the demo" button. An invite opens via a redirect. */
async function settled(page: Page) {
  await expect(page.getByRole("tab", { name: "Files & data" }).or(page.getByRole("button", { name: "Try the demo" })).first()).toBeVisible();
}

/**
 * Loads the demo's invented teams and people. The app starts empty, so tests that need a filled board call this
 * after opening the page. It takes the demo from `/team` (the board that offers it when empty), then returns to the
 * page and the `/explore` tab that were open. Everything stays in memory: only the address hash changes.
 */
export async function openDemo(page: Page) {
  await settled(page);
  const hash = await page.evaluate(() => location.hash);
  const open = (await page.getByRole("tab").count()) ? await page.getByRole("tab", { selected: true }).textContent() : null;
  if (!/^#\/team\b/.test(hash)) await page.evaluate(() => { location.hash = "#/team"; });
  await page.getByRole("button", { name: "Try the demo" }).first().click();
  await expect(page.getByRole("region", { name: "Demo" })).toBeVisible();
  if (!/^#\/team\b/.test(hash)) {
    await page.evaluate((h) => { location.hash = h || "#/"; }, hash);
    // Wait for the page that was open to draw again, so a test's next step never races the change back.
    await expect(page.getByRole("region", { name: "Demo" })).toBeVisible();
    if (/^#\/explore\b/.test(hash)) await expect(page.getByRole("tab", { name: "Files & data" })).toBeVisible();
    // The app moves focus to the new page's heading (or open tab) once it draws (`app-shell.tsx`): wait for that,
    // so a test that then moves focus itself (the skip link) isn't overtaken by it.
    await expect.poll(() => page.evaluate(() => {
      const main = document.getElementById("work");
      const active = document.activeElement;
      return !!main && !!active && active !== main && main.contains(active);
    })).toBe(true);
    if (open) await page.getByRole("tab", { name: open, exact: true }).click();
  }
}

/**
 * Loads only the demo's people, as a team pack, without the demo's usage export and costs. For tests that check
 * what the boards say when those are missing. Works from the landing page and from any tab.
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
 * Opens an invite link (`circle=…&view=…`) as a lead would: the invite opens `/me` (B5a PR 2) and sets the Circle;
 * then `/explore` opens on Files & data. `query` is the part after `#/?`.
 */
export async function inviteToExplore(page: Page, query: string) {
  await page.goto(`/#/?${query}`);
  await expect(page.getByRole("heading", { level: 1, name: "Where am I with AI?" })).toBeVisible();
  await page.evaluate(() => { location.hash = "#/explore"; });
  const tabs = page.getByRole("tab", { name: "Files & data" });
  const circle = page.getByRole("button", { name: "Open your Circle" });
  await expect(tabs.or(circle).first()).toBeVisible();
  if (await circle.isVisible()) await circle.click();
  await page.getByRole("tab", { name: "Files & data" }).click();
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

/** Back to a tab on `/explore` from a board, by the board's own "Files & data" link, keeping what is loaded. */
export async function openExploreTab(page: Page, tab: "Files & data" | "Settings" | "Split metrics") {
  await page.getByRole("link", { name: "Files & data" }).last().click();
  await page.getByRole("tab", { name: tab, exact: true }).click();
}

/** Opens Files & data on `/explore` from anywhere, by the address hash only, so what is loaded stays. */
export async function openFilesAndData(page: Page) {
  const tab = page.getByRole("tab", { name: "Files & data" });
  if (!(await tab.isVisible())) await page.evaluate(() => { location.hash = "#/explore"; });
  await tab.click();
}

/** "Try the demo" on the `/explore` landing page: it opens `/team` (B5b). Waits until that board has drawn. */
export async function demoFromLanding(page: Page) {
  await page.getByRole("button", { name: "Try the demo" }).click();
  await expect(page).toHaveURL(/#\/team$/);
  await expect(page.getByRole("heading", { level: 1, name: "How is my team doing?" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Demo" })).toBeVisible();
}
