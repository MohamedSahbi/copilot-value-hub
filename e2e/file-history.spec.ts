import { expect, test } from "@playwright/test";
import { openFilesAndData, openFileSection } from "./demo";
import { expectNoA11yIssues } from "./a11y";

const DIR = "test-data/file-history";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
});

test("Files & data lists each loaded file with what it added, newest first, and the list can be cleared", async ({ page }) => {
  await page.goto("/#/files");
  await page.locator('input[type="file"]').first().setInputFiles([
    `${DIR}/profile-finch-dev-sample.json`, `${DIR}/usage-team-finch-one-broken-line.ndjson`, `${DIR}/broken-profile.json`, `${DIR}/team-pack-newer-version.json`,
  ]);
  await openFileSection(page, "All files");
  const list = page.getByTestId("file-history");
  await expect(page.getByRole("heading", { name: /^Files loaded in this tab/ })).toContainText("(4)");
  let items = list.getByRole("listitem");
  await expect(items).toHaveCount(4);
  // Newest first: the last file picked is on top.
  // A file turned away before it is read is listed too.
  await expect(items.nth(0)).toContainText("team-pack-newer-version.json");
  await expect(items.nth(0)).toContainText("Not loaded");
  await expect(items.nth(0)).toContainText("made by a newer version");
  items = list.getByRole("listitem").filter({ hasNotText: "team-pack-newer-version.json" });
  await expect(items.nth(0)).toContainText("broken-profile.json");
  await expect(items.nth(0)).toContainText("Not loaded");
  await expect(items.nth(0)).toContainText("could not be read");
  await expect(items.nth(1)).toContainText("usage-team-finch-one-broken-line.ndjson");
  await expect(items.nth(1)).toContainText("Partly loaded");
  await expect(items.nth(1)).toContainText("usage for 1 user; 1 line skipped");
  await expect(items.nth(2)).toContainText("profile-finch-dev-sample.json");
  await expect(items.nth(2)).toContainText("Loaded");
  await expect(items.nth(2)).toContainText("1 profile");

  await expectNoA11yIssues(page, '[data-testid="file-history"]');

  // Clearing the list removes nothing else: the profile stays.
  await page.getByRole("button", { name: "Clear this list" }).click();
  await expect(list).toHaveCount(0);
  await openFileSection(page, "Profiles");
  await expect(page.getByRole("heading", { name: /^Profiles/ })).toContainText("(1)");
});

test("the file list is not kept after a reload", async ({ page }) => {
  await page.goto("/#/files");
  await page.locator('input[type="file"]').first().setInputFiles(`${DIR}/profile-finch-dev-sample.json`);
  await openFileSection(page, "All files");
  await expect(page.getByTestId("file-history").getByRole("listitem")).toHaveCount(1);
  const stored = await page.evaluate(() => JSON.stringify(localStorage) + JSON.stringify(sessionStorage));
  expect(stored).not.toContain("profile-finch-dev-sample");
  await page.reload();
  await openFileSection(page, "All files");
  await expect(page.getByTestId("file-history")).toHaveCount(0);
});

test("a slice loaded from Split per team shows in the list", async ({ page }) => {
  await page.goto("/#/files");
  await page.locator('input[type="file"]').first().setInputFiles(`${DIR}/profile-finch-dev-sample.json`);
  await openFilesAndData(page, "Split per team");
  await page.getByRole("region", { name: "Split the company usage export per team" }).locator('input[type="file"]').setInputFiles(`${DIR}/usage-team-finch-one-broken-line.ndjson`);
  await page.getByRole("button", { name: "Use handles from responses" }).click();
  await page.getByRole("button", { name: "Load slice into this board" }).click();
  await openFileSection(page, "All files");
  await openFileSection(page, "All files");
  const top = page.getByTestId("file-history").getByRole("listitem").first();
  await expect(top).toContainText("usage-team-finch-one-broken-line.ndjson");
  await expect(top).toContainText("Split per team");
  await expect(top).toContainText("a slice: usage for 1 user");
});
