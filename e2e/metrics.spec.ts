import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { openDemo } from "./demo";

// Step 4a: metric definitions in the app (ADR-0029) and the radar's text alternative.
const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

async function noSeriousIssues(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  const serious = violations.filter((v) => v.impact === "moderate" || v.impact === "serious" || v.impact === "critical");
  expect(serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length}) ${v.nodes.slice(0, 2).map((n) => n.html.slice(0, 160)).join(" | ")}`)).toEqual([]);
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
});

test("the radar chart has its scores as a table for screen readers", async ({ page }) => {
  await page.goto("/#/explore");
  await openDemo(page);
  const table = page.getByRole("table", { name: /scores 0 to 100/ }).first();
  await expect(table).toBeAttached();
  await expect(table.getByRole("rowheader").first()).toBeAttached();
  await noSeriousIssues(page);
});

test("credits and lines added are read from the usage export, with the definition beside them", async ({ page }) => {
  await page.goto("/#/?circle=Sample&view=person");
  await openDemo(page);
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
  await expect(page.getByText(/AI credits: the sum of ai_credits_used/)).toBeVisible();
  await expect(page.getByText(/Lines are activity, not value/)).toBeVisible();
  await noSeriousIssues(page);
});

test("a lead whose own handle is on the reports list is told it counts as Lead", async ({ page }) => {
  await page.goto("/#/explore");
  await openDemo(page);
  await page.getByRole("tab", { name: "Settings" }).click();
  const circle = page.getByRole("region", { name: "Your Circle" });
  await circle.getByLabel("You (the lead)").fill("tbroz");
  await circle.getByLabel("You (the lead)").blur();
  await circle.getByLabel("Your direct reports").fill("tbroz, lvesela");
  await circle.getByLabel("Your direct reports").blur();
  await expect(circle.getByText("Your own handle is on the list: it counts as Lead, not as a report.")).toBeVisible();
  await page.getByRole("tab", { name: "Team board" }).click();
  await expect(page.getByTestId("circle-count")).toContainText("1 of 1 direct report shared.");
});

test("a Fluency context note shows only when a Fluency file is attached", async ({ page }) => {
  const profile = (fluency: unknown) => ({
    schema: "cvh.profile/2",
    profile: {
      id: "r-synthetic-2", submittedAt: "2026-11-01T10:00:00Z", name: "Sam Example", handle: "samx",
      role: "Developer", department: "Example Dept", team: "Example Team", seniority: "Senior", environment: "VS Code",
      answers: { u1: "daily" }, notes: [{ about: "fluency", text: "My second laptop has no export." }], fluency,
    },
  });
  // This browser knows Sam's handle, so the file opens without "Is this you?".
  await page.addInitScript(() => localStorage.setItem("cvh:handle", "samx"));
  const file = (data: unknown) => ({ name: "profile-samx.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(data)) });
  await page.goto("/#/?circle=Platform&view=team");
  await openDemo(page);
  await page.getByRole("tab", { name: "Profile & tips" }).click();
  await page.locator('input[type="file"]').setInputFiles(file(profile(undefined)));
  await expect(page.getByRole("heading", { name: "Sam Example" })).toBeVisible();
  await expect(page.getByText("My second laptop has no export.")).toHaveCount(0);

  await page.goto("about:blank");
  await page.goto("/#/?circle=Platform&view=team");
  await openDemo(page);
  await page.getByRole("tab", { name: "Profile & tips" }).click();
  await page.locator('input[type="file"]').setInputFiles(file(profile([{ fileName: "fluency.json", importedAt: "2026-11-01T10:00:00Z", format: "cli-fluency", categories: [{ qid: "f1", name: "Prompt Engineering", stage: 2, evidence: [], tips: [] }] }])));
  await expect(page.getByText("My second laptop has no export.")).toBeVisible();
  await noSeriousIssues(page);
});

test("'About how many hours a week?' appears only under 'More than 8 hours' (decision 59)", async ({ page }) => {
  await page.goto("/#/?circle=Sample&view=team");
  await openDemo(page);
  await expect(page.getByRole("spinbutton", { name: "About how many hours a week?" })).toHaveCount(0);
  await page.getByText("More than 8 hours", { exact: true }).click();
  const box = page.getByRole("spinbutton", { name: "About how many hours a week?" });
  await expect(box).toBeVisible();
  await box.fill("20");
  await expect(page.getByText("I feel confident using Copilot in my everyday work.")).toBeVisible();
  await noSeriousIssues(page);
  await page.getByText("4–8 hours", { exact: true }).click();
  await expect(box).toHaveCount(0);
});
