import { expect, test } from "@playwright/test";
import { costsOn, openSampleProfiles, inviteToExplore } from "./demo";
import { expectNoA11yIssues } from "./a11y";

// B3c: a typical developer cost fills the hourly cost of teams with none typed, marked Estimated (ADR-0004, decision 201).
test.beforeEach(async ({ page }) => {
  await costsOn(page);
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
});

test("a cost band fills only empty hourly costs, says Estimated, and a typed number wins", async ({ page }) => {
  await inviteToExplore(page, "circle=Sample&view=team&cost=1");
  await openSampleProfiles(page);
  await page.getByRole("tab", { name: "Investment" }).click();
  await page.getByLabel("Currency label").fill("EUR");
  const bands = page.getByTestId("cost-bands");
  // Never prefilled: nothing is picked until the lead picks.
  for (const b of await bands.getByRole("button").all()) await expect(b).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByText("Estimated from a band")).toHaveCount(0);

  const portal = page.getByRole("group", { name: /Customer Portal/ });
  await portal.getByLabel("Hourly cost").fill("68");
  await portal.getByLabel("Hourly cost").blur();
  await bands.getByRole("button", { name: "120,000 EUR a year · 75 an hour" }).click();
  await expect(bands.getByRole("button", { name: /120,000/ })).toHaveAttribute("aria-pressed", "true");
  await expect(portal.getByLabel("Hourly cost")).toHaveValue("68");
  await expect(bands.getByTestId("band-filled")).toContainText("Kept as typed: Customer Portal");
  const other = page.getByRole("group", { name: /Fleet Insights/ });
  await expect(other.getByLabel("Hourly cost")).toHaveValue("75");
  await expect(other.getByText("Estimated")).toBeVisible();
  await expect(other.getByText(/from the 120,000 EUR a year band/)).toBeVisible();
  await expectNoA11yIssues(page);
  await bands.screenshot({ path: "test-results/b3c-cost-bands.png" });

  // Clicking into the box and out again keeps the band's Estimated (PR #74 review).
  await other.getByLabel("Hourly cost").focus();
  await other.getByLabel("Hourly cost").blur();
  await expect(other.getByText("Estimated")).toBeVisible();

  // Typing over the band makes it the lead's own number again.
  await other.getByLabel("Hourly cost").fill("80");
  await other.getByLabel("Hourly cost").blur();
  await expect(other.getByText("Estimated")).toHaveCount(0);

  await bands.getByRole("button", { name: "Clear the band" }).click();
  await expect(portal.getByLabel("Hourly cost")).toHaveValue("68");
});
