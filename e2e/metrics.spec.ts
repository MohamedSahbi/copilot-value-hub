import { expect, test } from "@playwright/test";
import { openDemo, inviteToExplore } from "./demo";
import { expectNoA11yIssues } from "./a11y";

// Step 4a: metric definitions in the app (ADR-0029) and the radar's text alternative.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
});

test("the radar chart has its scores as a table for screen readers", async ({ page }) => {
  await page.goto("/#/explore");
  await openDemo(page);
  const table = page.getByRole("table", { name: /scores 0 to 100/ }).first();
  await expect(table).toBeAttached();
  await expect(table.getByRole("rowheader").first()).toBeAttached();
  await expectNoA11yIssues(page);
});

test("credits and lines added are read from the usage export, with the definition beside them", async ({ page }) => {
  await inviteToExplore(page, "circle=Sample&view=person");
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
  await expectNoA11yIssues(page);
});

test("a lead whose own handle is on the reports list is told it counts as Lead", async ({ page }) => {
  await page.goto("/#/explore");
  await openDemo(page);
  await page.getByRole("tab", { name: "Settings" }).click();
  const circle = page.getByRole("region", { name: "Your Circle" });
  await circle.getByLabel("You (the lead)").fill("dev-tomas-sample");
  await circle.getByLabel("You (the lead)").blur();
  await circle.getByLabel("Your direct reports").fill("dev-tomas-sample, dev-lucie-sample");
  await circle.getByLabel("Your direct reports").blur();
  await expect(circle.getByText("Your own handle is on the list: it counts as Lead, not as a report.")).toBeVisible();
  await page.getByRole("tab", { name: "Team board" }).click();
  await expect(page.getByTestId("circle-count")).toContainText("1 of 1 direct report shared.");
});
