import { expect, test } from "@playwright/test";
import { openSettings, openFilesAndData, openFileSection } from "./demo";
import { expectNoA11yIssues } from "./a11y";

// A0b part 1 (ADR-0045): a person can have a GitHub handle, a work email or both; the list of direct reports and the
// profiles match on either. The browser keeps the handle, never the email.
const DIR = "test-data/work-email";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
});

test("direct reports match on a handle or a work email, and Add to Circle keeps the email", async ({ page }) => {
  await page.goto("/#/files");
  await page.locator('input[type="file"]').first().setInputFiles(
    ["team-pack-plover-reports.json", "profile-kestrel-email-only.json", "profile-gull-handle-and-email.json", "profile-snipe-not-on-list.json"].map((f) => `${DIR}/${f}`),
  );
  await openFilesAndData(page, "Profiles");
  const box = page.getByTestId("waiting-for");
  await expect(box).toContainText("2 of 3 direct reports shared.");
  await expect(box).toContainText("Waiting for: rail-dev-sample");
  await openFileSection(page, "Profiles");
  await expect(page.getByRole("columnheader", { name: "GitHub handle and work email" })).toBeVisible();
  await expect(page.getByRole("row", { name: /Kes Example/ })).toContainText("kestrel.sample@example.com");
  await expectNoA11yIssues(page);

  await page.getByRole("button", { name: "Add to Circle: snipe-dev-sample" }).click();
  await expect(box).toContainText("3 of 4");

  await openSettings(page);
  const list = page.getByRole("main").getByLabel("Your direct reports", { exact: true });
  await expect(list).toHaveValue("kestrel-dev-sample kestrel.sample@example.com\ngull.sample@example.com\nrail-dev-sample\nsnipe-dev-sample snipe.sample@example.com");
  await list.fill("rail-dev-sample\nplover-new@example.com\n<x>");
  await list.blur();
  await expect(page.getByText("Not GitHub handles or work emails, left out: <x>.")).toBeVisible();
  await expectNoA11yIssues(page, "#circle-h");
  expect(await page.evaluate(() => localStorage.getItem("cvh:settings"))).not.toContain("example.com");
});
