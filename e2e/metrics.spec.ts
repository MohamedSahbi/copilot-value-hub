import { expect, test } from "@playwright/test";
import { openDemo, inviteToFiles, openSettings, openFilesAndData, openFileSection } from "./demo";
import { expectNoA11yIssues } from "./a11y";

// Step 4a: metric definitions in the app (ADR-0029).

test("credits and lines added are read from the usage export, with the definition beside them", async ({ page }) => {
  await inviteToFiles(page, "circle=Sample&view=person");
  await openDemo(page);
  await openFilesAndData(page);
  const ndjson = [
    { user_login: "dev-one", day: "2026-11-02", ai_credits_used: 1.5, loc_added_sum: 40, used_cli: true },
    { user_login: "dev-two", day: "2026-11-02", used_chat: true },
  ].map((l) => JSON.stringify(l)).join("\n");
  await page.locator('input[type="file"]').setInputFiles({ name: "usage.ndjson", mimeType: "application/x-ndjson", buffer: Buffer.from(ndjson) });

  // The demo's 19 users come first: find the new ones with the search box.
  await openFileSection(page, "Usage export");
  const search = page.getByRole("searchbox", { name: "Search usage metrics" });
  const table = page.getByRole("table", { name: "Usage metrics per GitHub user" });
  await search.fill("dev-one");
  const one = table.getByRole("row", { name: /dev-one/ });
  await expect(one).toContainText("1.5");
  await expect(one).toContainText("40");
  await search.fill("dev-two");
  await expect(table.getByRole("row", { name: /dev-two/ })).toContainText("Not in the file");

  await page.getByRole("button", { name: "How this is calculated" }).last().click();
  await expect(page.getByText(/Active days: days with at least one prompt/)).toBeVisible();
  await expect(page.getByText(/AI credits: the sum of ai_credits_used/)).toBeVisible();
  await expect(page.getByText(/Lines are activity, not value/)).toBeVisible();
  await expectNoA11yIssues(page);
});

test("a lead whose own handle is on the reports list is told it counts as Lead", async ({ page }) => {
  await page.goto("/#/files");
  await openDemo(page);
  await openSettings(page);
  const circle = page.getByRole("main");
  await circle.getByLabel("You (the lead)").fill("dev-tomas-sample");
  await circle.getByLabel("You (the lead)").blur();
  await circle.getByLabel("Your direct reports", { exact: true }).fill("dev-tomas-sample, dev-lucie-sample");
  await circle.getByLabel("Your direct reports", { exact: true }).blur();
  await expect(circle.getByText("Your own handle is on the list: it counts as Lead, not as a report.")).toBeVisible();
  await openFilesAndData(page);
  await openFileSection(page, "Profiles");
  await expect(page.getByTestId("waiting-for")).toContainText("1 of 1 direct report shared.");
});
