import { expect, test } from "@playwright/test";
import { openFileSection } from "./demo";
import { expectNoA11yIssues } from "./a11y";

// Step B5c: a lead's whole path through Settings and Files & data, now pages of their own (AGENTS.md, Consistency):
// arrive from the start page, set up a Circle in three steps, load the team's files, find one person in the side
// list's Profiles, leave for a board and come back with nothing lost. Test data: test-data/files-and-settings/.

const DIR = "test-data/landing-and-demo/";
const FILES = ["profile-kite-dev-sample.json", "profile-wren-dev-sample.json", "profile-lark-lead-sample.json", "usage-team-heron.ndjson"].map((f) => DIR + f);

test("a lead sets up a Circle, loads the team's files, finds one person, leaves and comes back", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  // Arrive: the start page; Settings is in the menu, next to the boards.
  await page.goto("/");
  await page.getByRole("navigation", { name: "Boards" }).getByRole("link", { name: "Settings", exact: true }).click();
  const circle = page.getByRole("region", { name: "Set up a Circle" });
  await expect(circle).toBeVisible();
  await expect(circle.getByRole("button", { name: "Copy" })).toBeDisabled();

  // Act: three steps, then the invite link is ready.
  await circle.getByLabel("Circle name").fill("Heron Circle");
  await circle.getByLabel("Your team").fill("Team Heron");
  await circle.getByLabel("Your team").blur();
  await expect(circle.getByRole("radio", { name: /Team level/ })).toBeChecked();
  await expect(circle.getByRole("button", { name: "Copy" })).toBeEnabled();
  await expect(circle.getByLabel("Invite link")).toHaveValue(/circle=Heron/);
  await expectNoA11yIssues(page);

  // Then the files, from the page's own row of links.
  await page.getByRole("navigation", { name: "More" }).getByRole("link", { name: "Files & data" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Files & data" })).toBeVisible();
  const yours = page.getByRole("region", { name: "All files" });
  await page.locator('input[type="file"]').first().setInputFiles(FILES);
  await expect(yours.getByRole("cell", { name: "3 profiles" })).toBeVisible();
  await expect(yours.getByRole("cell", { name: /3 users/ })).toBeVisible();

  // Find one person: the search keeps only matching rows.
  await openFileSection(page, "Profiles");
  const profiles = page.getByRole("region", { name: /^Profiles/ });
  await profiles.getByRole("searchbox", { name: "Search profiles" }).fill("wren");
  await expect(profiles.getByRole("row")).toHaveCount(2);
  await expect(profiles).toContainText('1 of 3 profiles match "wren"');
  await expectNoA11yIssues(page);

  // Leave for a board and come back: what is loaded and the Circle are still there.
  await page.getByRole("navigation", { name: "Boards" }).getByRole("link", { name: "Team", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "How is my team doing?" })).toBeVisible();
  await page.getByRole("navigation", { name: "Boards" }).getByRole("link", { name: "Files & data", exact: true }).click();
  await openFileSection(page, "Profiles");
  await expect(page.getByRole("heading", { name: /^Profiles/ })).toContainText("(3)");
  await page.getByRole("navigation", { name: "Boards" }).getByRole("link", { name: "Settings", exact: true }).click();
  await expect(page.getByRole("region", { name: "Set up a Circle" }).getByLabel("Circle name")).toHaveValue("Heron Circle");
  expect(errors).toEqual([]);
});

test("with the demo, the long tables show 10 rows a page, or 20, and page through", async ({ page }) => {
  await page.goto("/#/files");
  await page.getByRole("button", { name: "Try the demo" }).click();
  await openFileSection(page, "Profiles");
  const profiles = page.getByRole("region", { name: /^Profiles/ });
  // 10 rows and the header row.
  await expect(profiles.getByRole("row")).toHaveCount(11);
  await expect(profiles).toContainText("Showing 1–10 of 20 profiles");
  await profiles.getByRole("button", { name: "Next profiles" }).click();
  await expect(profiles).toContainText("Showing 11–20 of 20 profiles");
  await expect(profiles.getByRole("button", { name: "Next profiles" })).toBeDisabled();
  await profiles.getByRole("combobox", { name: "Rows per page" }).click();
  await page.getByRole("option", { name: "20" }).click();
  await expect(profiles.getByRole("row")).toHaveCount(21);

  await openFileSection(page, "Usage export");
  const usage = page.getByRole("region", { name: /^Usage metrics/ });
  await expect(usage).toContainText("Showing 1–10 of 19 users");
  await usage.getByRole("searchbox", { name: "Search usage metrics" }).fill("nobody-here");
  await expect(usage).toContainText('No users match "nobody-here".');
});
