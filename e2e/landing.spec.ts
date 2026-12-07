import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// The app opens empty, on a landing page; the demo is a choice, not the starting point.
const DIR = "test-data/landing-and-demo/";
const FILES = ["profile-kite-dev-sample.json", "profile-wren-dev-sample.json", "profile-lark-lead-sample.json", "usage-team-heron.ndjson"].map((f) => DIR + f);

async function noSeriousIssues(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const serious = violations.filter((v) => v.impact === "moderate" || v.impact === "serious" || v.impact === "critical");
  expect(serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
}

test("the app opens empty on a landing page with no invented teams, and no accessibility issues", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("What is GitHub Copilot worth");
  await expect(page.getByRole("tab")).toHaveCount(0);
  await expect(page.getByText("Customer Portal")).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Try the demo" })).toBeVisible();
  await noSeriousIssues(page);
  expect(errors).toEqual([]);
});

test("the demo fills the board, opens a sample profile at team level, and can be left again", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  await page.goto("/");
  await page.getByRole("button", { name: "Try the demo" }).click();
  const bar = page.getByRole("region", { name: "Demo" });
  // The button that had focus is gone: focus moves to the open tab.
  await expect(page.getByRole("tab", { name: "Team board" })).toBeFocused();
  await expect(bar).toContainText("These teams and people are invented.");
  await expect(page.getByRole("tab", { name: "Team board" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel")).toContainText("Customer Portal");
  await noSeriousIssues(page);

  // Team level shows only your own profile: the sample stands in for it.
  await page.getByRole("tab", { name: "Profile & tips" }).click();
  await expect(page.getByText("No profile of yours yet")).toBeVisible();
  await bar.getByRole("button", { name: "Open the sample profile" }).click();
  await expect(page.getByRole("tab", { name: "Profile & tips" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel")).toContainText("Lucie Veselá");
  await noSeriousIssues(page);

  await bar.getByRole("button", { name: "Leave the demo" }).click();
  await expect(bar).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("What is GitHub Copilot worth");
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
});

test("files picked on the landing page load straight into Files & data, without the demo", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  await page.goto("/");
  await page.locator('input[type="file"]').setInputFiles(FILES);
  await expect(page.getByRole("tab", { name: "Files & data" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tab", { name: "Files & data" })).toBeFocused();
  await expect(page.getByRole("heading", { name: /^Profiles/ })).toContainText("(3)");
  await expect(page.getByRole("region", { name: "Demo" })).toHaveCount(0);
  await page.getByRole("tab", { name: "Team board" }).click();
  await expect(page.getByRole("tabpanel")).toContainText("Team Heron");
  await expect(page.getByRole("tabpanel")).not.toContainText("Customer Portal");
});

test("the landing page's choices open the Self-assessment and the Circle setup", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start the self-assessment" }).click();
  await expect(page.getByRole("tab", { name: "Self-assessment" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tab", { name: "Self-assessment" })).toBeFocused();

  await page.reload();
  await page.getByRole("button", { name: "Set up your Circle" }).click();
  await expect(page.getByRole("tab", { name: "Settings" })).toHaveAttribute("aria-selected", "true");
  await page.getByLabel("Circle name").fill("Heron Circle");
  await page.getByLabel("Circle name").blur();
  await page.reload();
  await expect(page.getByRole("main")).toContainText("This browser is set up for the Circle Heron Circle.");
  await expect(page.getByRole("button", { name: "Open your Circle" })).toBeVisible();
});

test("an invite skips the landing page and opens the Self-assessment; its empty board offers the demo", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  await page.goto("/#/?circle=Heron&view=team");
  await expect(page.getByRole("tab", { name: "Self-assessment" })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("tab", { name: "Team board" }).click();
  await page.getByRole("button", { name: "Try the demo" }).click();
  await expect(page.getByRole("region", { name: "Demo" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Team board" })).toBeFocused();
});

test("leaving the demo keeps your own files and the tabs, with focus on the open tab", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  await page.goto("/");
  await page.getByRole("button", { name: "Try the demo" }).click();
  await page.getByRole("tab", { name: "Files & data" }).click();
  await page.locator('input[type="file"]').setInputFiles(FILES[0]);
  await expect(page.getByRole("heading", { name: /^Profiles/ })).toContainText(/\(17\)/);
  await page.getByRole("region", { name: "Demo" }).getByRole("button", { name: "Leave the demo" }).click();
  await expect(page.getByRole("region", { name: "Demo" })).toHaveCount(0);
  await expect(page.getByRole("tab", { name: "Team board" })).toBeFocused();
  await expect(page.getByRole("tabpanel")).toContainText("Team Heron");
  await expect(page.getByRole("tabpanel")).not.toContainText("Customer Portal");
});
