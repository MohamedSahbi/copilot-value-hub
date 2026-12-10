import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { openDemo, openSampleProfiles, showEveryTeam, costsOn } from "./demo";

// Cost on, as before B3a made it off by default (ADR-0040).
test.beforeEach(({ page }) => costsOn(page));

// Step 5b: numbers that are honest about their gaps, and asks before anything personal happens.
// Uses the hand-check files in test-data/numbers-and-privacy/ (see its README).
const DIR = "test-data/numbers-and-privacy/";
const fileOf = (name: string) => ({ name, mimeType: name.endsWith(".ndjson") ? "application/x-ndjson" : "application/json", buffer: readFileSync(DIR + name) });

async function noIssues(page: Page, selector?: string) {
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
  const b = new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]);
  const { violations } = await (selector ? b.include(selector) : b).analyze();
  expect(violations.filter((v) => v.impact !== "minor").map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
});

test("two machines with the same stages both attach; removing the last file says its stages stay, and can clear them", async ({ page }) => {
  await page.goto("/#/explore");
  await openDemo(page);
  await page.getByRole("tab", { name: "Self-assessment" }).click();
  const input = page.locator('input[type="file"]');
  await input.setInputFiles(fileOf("fluency-work-laptop.json"));
  await expect(page.getByRole("button", { name: "Remove fluency-work-laptop.json" })).toBeVisible();
  await input.setInputFiles(fileOf("fluency-home-laptop.json"));
  await expect(page.getByRole("button", { name: "Remove fluency-home-laptop.json" })).toBeVisible();
  await expect(page.getByText("Your 2 files are added together")).toBeVisible();
  const prompt = page.getByRole("radiogroup", { name: /prompt/i }).first();
  await expect(prompt.getByRole("radio", { checked: true })).toHaveCount(1);

  await page.getByRole("button", { name: "Remove fluency-work-laptop.json" }).click();
  await page.getByRole("button", { name: "Remove fluency-home-laptop.json" }).click();
  const left = page.getByRole("status").filter({ hasText: "The file is removed." });
  await expect(left).toContainText("stay as your answers");
  await noIssues(page);
  await left.getByRole("button", { name: "Clear those stages" }).click();
  await expect(prompt.getByRole("radio", { checked: true })).toHaveCount(0);
});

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
  await noIssues(page, '[role="alertdialog"]');
  await ask.getByRole("button", { name: "Keep EUR" }).click();
  await page.getByRole("tab", { name: "Investment" }).click();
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
  await page.getByRole("tab", { name: "Investment" }).click();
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
  // rnovak's export has no code generations: shown as missing, not 0.
  await expect(usage.getByRole("row", { name: /rnovak/ })).toContainText("Not in the file");

  await page.getByRole("tab", { name: "Investment" }).click();
  await expect(page.getByRole("cell", { name: /Self-reported: no one in this team is matched to the usage export/ }).first()).toBeVisible();
  const chain = page.getByRole("region", { name: "Value chain" });
  await expect(chain.getByText(/No one matched in Fleet Insights\. Active seats can't be counted/)).toBeVisible();
  await expect(page.getByRole("table", { name: "Paid vs active seats per team" }).getByRole("row", { name: /Fleet Insights/ })).toHaveCount(0);
  const roi = page.getByRole("region", { name: "Return on investment, as a range" });
  await expect(roi.getByText(/this usage export has no AI credits, so the credit price can't be used/)).toBeVisible();
  await noIssues(page);
});

test("switching Experience and AI fluency off takes their lens and stage change out of the value chain (ADR-0015)", async ({ page }) => {
  await page.goto("/#/explore");
  await openDemo(page);
  await page.getByRole("tab", { name: "Settings" }).click();
  await page.getByRole("switch", { name: /^Experience/ }).click();
  await page.getByRole("switch", { name: /^AI fluency/ }).click();
  await page.getByRole("tab", { name: "Investment" }).click();
  const chain = page.getByRole("region", { name: "Value chain" });
  await expect(chain.getByText("AI fluency is switched off for this Circle (Settings), so there is no change in stage to show.")).toBeVisible();
  await expect(chain.getByText(/I feel confident using Copilot/)).toHaveCount(0);
});
