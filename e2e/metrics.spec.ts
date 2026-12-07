import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Step 4a: metric definitions in the app (ADR-0029) and the radar's text alternative.
const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

async function noSeriousIssues(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  const serious = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
});

test("the radar chart has its scores as a table for screen readers", async ({ page }) => {
  await page.goto("/");
  const table = page.getByRole("table", { name: /scores 0 to 100/ }).first();
  await expect(table).toBeAttached();
  await expect(table.getByRole("rowheader").first()).toBeAttached();
  await noSeriousIssues(page);
});

test("credits and lines added are read from the usage export, with the definition beside them", async ({ page }) => {
  await page.goto("/#/?circle=Sample&view=person");
  await page.getByRole("tab", { name: "Files & data" }).click();
  const ndjson = [
    { user_login: "dev-one", day: "2026-11-02", ai_credits_used: 1.5, loc_added_sum: 40, used_cli: true },
    { user_login: "dev-two", day: "2026-11-02", used_chat: true },
  ].map((l) => JSON.stringify(l)).join("\n");
  await page.locator('input[type="file"]').setInputFiles({ name: "usage.ndjson", mimeType: "application/x-ndjson", buffer: Buffer.from(ndjson) });

  const table = page.getByRole("table", { name: "Usage metrics per GitHub user" });
  const one = table.getByRole("row", { name: /dev-one/ });
  await expect(one).toContainText("1.5");
  await expect(one).toContainText("40");
  await expect(table.getByRole("row", { name: /dev-two/ })).toContainText("Not in the file");

  await page.getByRole("button", { name: "How this is calculated" }).last().click();
  await expect(page.getByText(/Active days: days with at least one prompt/)).toBeVisible();
  await noSeriousIssues(page);
});
