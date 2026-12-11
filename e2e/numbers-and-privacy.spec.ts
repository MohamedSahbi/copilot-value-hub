import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { openDemo, openSampleProfiles, showEveryTeam, costsOn, openCostForm } from "./demo";
import { expectNoA11yIssues } from "./a11y";

// Cost on, as before B3a made it off by default (ADR-0040).
test.beforeEach(({ page }) => costsOn(page));

// Step 5b: numbers that are honest about their gaps, and asks before anything personal happens.
// Uses the hand-check files in test-data/numbers-and-privacy/ (see its README).
const DIR = "test-data/numbers-and-privacy/";
const fileOf = (name: string) => ({ name, mimeType: name.endsWith(".ndjson") ? "application/x-ndjson" : "application/json", buffer: readFileSync(DIR + name) });

test("a pack with costs only loads them, and a pack in another currency asks which label to use", async ({ page }) => {
  await page.goto("/#/explore");
  await openDemo(page);
  await page.getByRole("tab", { name: "Files & data" }).click();
  const input = page.locator('input[type="file"]');
  await input.setInputFiles(fileOf("team-pack-costs-only-eur.json"));
  // No settings in the pack: the page's Circle settings stay as they are.
  await expect(page.getByText("Loaded costs for Customer Portal, Fleet Insights").first()).toBeVisible();
  await expect(page.getByText(/no profiles found/)).toHaveCount(0);

  await input.setInputFiles(fileOf("team-pack-costs-only-usd.json"));
  const ask = page.getByRole("alertdialog", { name: "Costs in EUR and USD. Which label should this page use?" });
  await expect(ask).toContainText("Costs are not converted");
  await expectNoA11yIssues(page, '[role="alertdialog"]');
  await ask.getByRole("button", { name: "Keep EUR" }).click();
  await openCostForm(page);
  await expect(page.getByLabel("Currency label")).toHaveValue("EUR");
});

test("two packs in different currencies loaded together on a fresh page also ask (PR #27 review)", async ({ page }) => {
  await page.goto("/#/explore");
  await openDemo(page);
  await page.getByRole("tab", { name: "Files & data" }).click();
  await page.locator('input[type="file"]').setInputFiles([fileOf("team-pack-costs-only-eur.json"), fileOf("team-pack-costs-only-usd.json")]);
  const ask = page.getByRole("alertdialog", { name: "Costs in EUR and USD. Which label should this page use?" });
  await expect(ask).toBeVisible();
  await ask.getByRole("button", { name: "Use USD" }).click();
  await openCostForm(page);
  await expect(page.getByLabel("Currency label")).toHaveValue("USD");
});

test("usage without credits: gaps are named, never shown as 0, idle seats or a silent fallback", async ({ page }) => {
  await page.goto("/#/explore");
  await openSampleProfiles(page);
  await page.getByRole("tab", { name: "Files & data" }).click();
  await page.locator('input[type="file"]').setInputFiles([fileOf("usage-customer-portal-no-credits.ndjson"), fileOf("team-pack-costs-only-eur.json")]);
  // Only a few people per team are in this export: show every team, so the seats chart has rows (ADR-0044).
  await showEveryTeam(page);
  const usage = page.getByRole("table", { name: "Usage metrics per GitHub user" });
  // dev-radek-sample's export has no code generations: shown as missing, not 0.
  await expect(usage.getByRole("row", { name: /dev-radek-sample/ })).toContainText("Not in the file");

  // The cost form says, per team, why it isn't counted yet: never a 0 or a silent fallback.
  await openCostForm(page);
  await expect(page.getByTestId("cost-form")).toContainText("this usage export has no AI credits, so the credit price can't be used");
  await expectNoA11yIssues(page);
});
