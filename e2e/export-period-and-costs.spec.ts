import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { openDemo, showEveryTeam, costsOn } from "./demo";

// Cost on, as before B3a made it off by default (ADR-0040).
test.beforeEach(({ page }) => costsOn(page));

// Step A4: the export period flag, a cleared team that stays cleared, and honest currency labels.
// Uses the hand-check files in test-data/export-period-and-costs/ (see its README).
const DIR = "test-data/export-period-and-costs/";
const HERON = ["kite-dev", "wren-dev", "lark-lead"].map((h) => `test-data/landing-and-demo/profile-${h}-sample.json`);
const fileOf = (path: string) => ({ name: path.split("/").pop()!, mimeType: path.endsWith(".ndjson") ? "application/x-ndjson" : "application/json", buffer: readFileSync(path) });

async function noIssues(page: Page) {
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.filter((v) => v.impact !== "minor").map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
}

/** Opens Investment with the cost inputs unfolded. */
async function openCosts(page: Page) {
  await page.getByRole("tab", { name: "Investment" }).click();
  const summary = page.locator("summary", { hasText: "Costs per team, this month" });
  await expect(summary).toBeVisible();
  // Wait for the tab to render before reading whether the box is open, or a click could fold it.
  const details = page.locator("details").filter({ has: summary });
  if (!(await details.evaluate((d: HTMLDetailsElement) => d.open))) await summary.click();
  await expect(page.getByLabel("Currency label")).toBeVisible();
}

const load = async (page: Page, paths: string[]) => {
  await page.getByRole("tab", { name: "Files & data" }).click();
  await page.locator('input[type="file"]').first().setInputFiles(paths.map(fileOf));
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
});

test("an export far longer than a month is flagged by the value chain; the demo's month is not", async ({ page }) => {
  await page.goto("/#/explore");
  await openDemo(page);
  await page.getByRole("tab", { name: "Investment" }).click();
  await expect(page.getByRole("heading", { name: "Value chain" })).toBeVisible();
  await expect(page.getByTestId("period-note")).toHaveCount(0);

  await load(page, [DIR + "usage-90-days.ndjson"]);
  await page.getByRole("tab", { name: "Investment" }).click();
  const note = page.getByTestId("period-note");
  await expect(note).toContainText("covers 90 days (2026-09-01 to 2026-11-29), much more than a month");
  await noIssues(page);
});

test("a team whose costs were cleared is not filled again by an older team pack", async ({ page }) => {
  await page.goto("/#/explore");
  await page.locator('input[type="file"]').first().setInputFiles(HERON.map(fileOf));
  await showEveryTeam(page);
  await openCosts(page);
  const seats = page.getByRole("group", { name: /Team Heron/ }).getByLabel("Paid seats", { exact: true });
  await seats.fill("3");
  await seats.blur();
  await seats.fill("");
  await seats.blur();

  await load(page, [DIR + "team-pack-october-costs.json"]);
  await expect(page.getByText("newer costs already on this page kept for Team Heron").first()).toBeAttached();
  await openCosts(page);
  await expect(seats).toHaveValue("");
});

test("a newer pack holding only a clear empties older costs and says so", async ({ page }) => {
  await page.goto("/#/explore");
  await page.locator('input[type="file"]').first().setInputFiles(HERON.map(fileOf));
  await showEveryTeam(page);
  await load(page, [DIR + "team-pack-october-costs.json"]);
  await openCosts(page);
  const seats = page.getByRole("group", { name: /Team Heron/ }).getByLabel("Paid seats", { exact: true });
  await expect(seats).toHaveValue("9");
  await load(page, [DIR + "team-pack-heron-cleared.json"]);
  await expect(page.getByText("Loaded cleared costs for Team Heron").first()).toBeAttached();
  await openCosts(page);
  await expect(seats).toHaveValue("");
});

test("three currency labels: the warning comes after the load and points to the label, or to Settings when costs are off", async ({ page }) => {
  await page.goto("/#/explore");
  await openDemo(page);
  await load(page, ["test-data/numbers-and-privacy/team-pack-costs-only-eur.json"]);
  await expect(page.getByText(/Loaded costs for/).first()).toBeAttached();
  await load(page, ["test-data/numbers-and-privacy/team-pack-costs-only-usd.json", DIR + "team-pack-costs-only-gbp.json"]);
  const warning = page.getByText("Costs in EUR, USD and GBP. This page keeps EUR.");
  await expect(warning).toBeVisible();
  await expect(warning).toContainText('under "Costs per team, this month" on Investment');
  await openCosts(page);
  await expect(page.getByLabel("Currency label")).toHaveValue("EUR");

  await page.reload();
  await openDemo(page);
  await page.getByRole("tab", { name: "Settings" }).click();
  await page.getByRole("switch", { name: /^Costs per team/ }).click();
  await load(page, ["test-data/numbers-and-privacy/team-pack-costs-only-eur.json"]);
  await expect(page.getByText(/Loaded costs for/).first()).toBeAttached();
  await load(page, ["test-data/numbers-and-privacy/team-pack-costs-only-usd.json", DIR + "team-pack-costs-only-gbp.json"]);
  await expect(page.getByText("Costs in EUR, USD and GBP.")).toContainText("switch them on in Settings");
});

test("the demo's EUR label leaves with it, a label you typed stays, and demo costs hide under another label", async ({ page }) => {
  await page.goto("/#/explore");
  await openDemo(page);
  await load(page, HERON);
  await showEveryTeam(page);
  await openCosts(page);
  const label = page.getByLabel("Currency label");
  await expect(label).toHaveValue("EUR");

  // Another label: the demo's invented EUR costs are left out, not relabelled.
  await label.fill("USD");
  await expect(page.getByTestId("demo-costs-hidden")).toContainText("left out while the label says USD");
  await expect(page.getByRole("group", { name: /Customer Portal/ }).getByLabel("Paid seats", { exact: true })).toHaveValue("");
  await label.fill("EUR");
  await expect(page.getByTestId("demo-costs-hidden")).toHaveCount(0);
  await expect(page.getByRole("group", { name: /Customer Portal/ }).getByLabel("Paid seats", { exact: true })).toHaveValue("6");

  // Typing in a hidden demo team starts from the empty boxes on screen: the invented EUR numbers never come back.
  await label.fill("USD");
  const portal = page.getByRole("group", { name: /Customer Portal/ });
  await portal.getByLabel("Paid seats", { exact: true }).fill("3");
  await portal.getByLabel("Paid seats", { exact: true }).blur();
  await expect(portal.getByLabel("Licence price", { exact: true })).toHaveValue("");
  await label.fill("EUR");
  await expect(portal.getByLabel("Paid seats", { exact: true })).toHaveValue("3");
  await expect(portal.getByLabel("Licence price", { exact: true })).toHaveValue("");

  // Typed by hand, so it is yours and stays after leaving the demo.
  await page.getByRole("region", { name: "Demo" }).getByRole("button", { name: "Leave the demo" }).click();
  await openCosts(page);
  await expect(label).toHaveValue("EUR");
});

test("the demo's own label goes when the demo is left", async ({ page }) => {
  await page.goto("/#/explore");
  await openDemo(page);
  await load(page, HERON);
  await showEveryTeam(page);
  await page.getByRole("region", { name: "Demo" }).getByRole("button", { name: "Leave the demo" }).click();
  await openCosts(page);
  await expect(page.getByLabel("Currency label")).toHaveValue("");
});

test("costs for teams with no profile on the page are named, not dropped silently", async ({ page }) => {
  await page.goto("/#/explore");
  await page.locator('input[type="file"]').first().setInputFiles(HERON.map(fileOf));
  await showEveryTeam(page);
  await load(page, ["test-data/numbers-and-privacy/team-pack-costs-only-eur.json"]);
  await expect(page.getByText("no profiles from Customer Portal, Fleet Insights yet").first()).toBeAttached();
  await openCosts(page);
  const note = page.getByTestId("costs-no-profiles");
  await expect(note).toContainText("Costs are loaded for Customer Portal and Fleet Insights, but no one from those teams has shared a profile");
  await noIssues(page);
});
