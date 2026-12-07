import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Step 4b: value chain charts, Experience lens and ROI range on the Investment tab (ADR-0003, ADR-0004).
const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
async function noSeriousIssues(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  const serious = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length}) ${v.nodes.slice(0, 2).map((n) => n.html.slice(0, 160)).join(" | ")}`)).toEqual([]);
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
});

test("each chart says what unlocks it, and the Experience lens sits beside it", async ({ page }) => {
  await page.goto("/#/?circle=Sample&view=team");
  await page.getByRole("tab", { name: "Investment" }).click();
  const chain = page.getByRole("region", { name: "Value chain" });
  await expect(chain.getByText("Add the usage export (Files & data) to see paid vs active seats.")).toBeVisible();
  await expect(chain.getByText("Add the usage export (Files & data) to see credits vs output.")).toBeVisible();
  await expect(chain.getByText(/Type every cost above to see the ROI range/)).toBeVisible();
  await expect(chain.getByText("How people feel").first()).toBeVisible();
  await expect(chain.getByText(/I feel confident using Copilot/).first()).toBeVisible();
  await noSeriousIssues(page);
});

test("with the usage export and typed costs, seats, credits vs output and the ROI range appear (ADR-0004)", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/#/?circle=Sample&view=team");
  await page.getByRole("tab", { name: "Files & data" }).click();
  const handles = ["tbroz", "lvesela", "mholub", "akrejci", "jpeeters", "edvorakova", "pjanssens", "sclaes", "oriha", "kmala", "dwouters", "hkovarova", "rnovak", "lmaes", "jsvoboda", "psimkova"];
  const lines = handles.map((h, i) => JSON.stringify({ user_login: h, day: "2026-11-02", user_initiated_interaction_count: i % 5 ? 2 : 0, ai_credits_used: 3, loc_added_sum: 50 + i }));
  await page.locator('input[type="file"]').setInputFiles({ name: "usage.ndjson", mimeType: "application/x-ndjson", buffer: Buffer.from(lines.join("\n")) });
  await expect(page.getByRole("table", { name: "Usage metrics per GitHub user" })).toBeVisible();

  await page.getByRole("tab", { name: "Investment" }).click();
  await page.getByLabel("Currency label").fill("EUR");
  const team = page.getByRole("group", { name: /Customer Portal/ });
  for (const [label, value] of [["Paid seats", "6"], ["Licence price", "19"], ["Price per AI credit", "0.04"], ["Training hours", "8"], ["Practice hours", "16"], ["Hourly cost", "50"]]) {
    await team.getByLabel(label, { exact: true }).fill(value);
    await team.getByLabel(label, { exact: true }).blur();
  }
  const seats = page.getByRole("table", { name: "Paid vs active seats per team" });
  await expect(seats.getByRole("row", { name: /Customer Portal/ })).toContainText("6");
  await expect(page.getByRole("table", { name: "AI credits vs lines added" })).toBeAttached();
  const roi = page.getByRole("figure", { name: "Return on investment, as a range" });
  await expect(roi.getByText("Estimated", { exact: true })).toBeVisible();
  await expect(roi.getByText(/expected [+−]?\d+%/)).toBeVisible();
  await expect(roi.getByText(/h a week each/)).toBeVisible();
  await expect(roi.getByText(/Win:|Frustration:/).first()).toBeVisible();
  await noSeriousIssues(page);

  // Costs are never kept by the browser (ADR-0022).
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain("hourlyCost");
  expect(errors).toEqual([]);
});
