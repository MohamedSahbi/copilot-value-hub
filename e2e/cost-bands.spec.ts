import { expect, test } from "@playwright/test";
import { costsOn, openCostForm, openSampleProfiles, inviteToFiles, openPageFromBoard } from "./demo";
import { expectNoA11yIssues } from "./a11y";

// B3c, on `/value` since B5b: a typical developer cost fills the hourly cost of teams with none typed, marked Estimated (ADR-0004, decision 201).
test.beforeEach(async ({ page }) => {
  await costsOn(page);
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
});

test("a cost band fills only empty hourly costs, says Estimated, and a typed number wins", async ({ page }) => {
  await inviteToFiles(page, "circle=Sample&view=team&cost=1");
  await openSampleProfiles(page);
  await openCostForm(page);
  const bands = page.getByTestId("cost-bands");
  // A band needs a currency label first, so "120,000 a year" never shows without one (PR #74 review).
  await page.getByLabel("Currency label").fill("");
  await expect(bands.getByTestId("band-needs-currency")).toBeVisible();
  await expect(bands.getByRole("button", { name: /120,000/ })).toBeDisabled();
  await page.getByLabel("Currency label").fill("EUR");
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

test("loading an older team pack keeps the newer costs typed here and says so", async ({ page }) => {
  await inviteToFiles(page, "circle=Sample&view=team&cost=1");
  await openSampleProfiles(page);
  await openCostForm(page);
  const team = page.getByRole("group", { name: /Customer Portal/ });
  await team.getByLabel("Paid seats", { exact: true }).fill("6");
  await team.getByLabel("Paid seats", { exact: true }).blur();

  const pack = {
    schema: "cvh.teampack/2", createdAt: "2026-01-01T00:00:00Z",
    profiles: [{ id: "ex1-1", submittedAt: "2026-01-01T09:00:00Z", name: "Example One", handle: "ex1", role: "Developer",
      department: "Example Dept", team: "Example Team", seniority: "Senior", environment: "VS Code", answers: { f1: "explorer" } }],
    costs: { currency: "EUR", teams: { "Customer Portal": { paidSeats: 99 }, "Example Team": { paidSeats: 3 } } },
  };
  await openPageFromBoard(page, "Files & data");
  await page.locator('input[type="file"]').first().setInputFiles({ name: "pack.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(pack)) });
  await expect(page.getByText(/costs for Example Team, newer costs already on this page kept for Customer Portal/).first()).toBeAttached();
  await openCostForm(page);
  await expect(page.getByRole("group", { name: /Customer Portal/ }).getByLabel("Paid seats", { exact: true })).toHaveValue("6");
});

test("a lead picks their team on /value: the cost card and the form show that team only, and /team links there", async ({ page }) => {
  await page.goto("/#/team");
  await page.getByRole("button", { name: "Try the demo" }).click();
  await page.getByRole("link", { name: "Settings" }).last().click();
  const costs = page.getByRole("switch", { name: /Costs per team/ });
  if ((await costs.getAttribute("aria-checked")) !== "true") await costs.click();
  await expect(costs).toHaveAttribute("aria-checked", "true");
  await page.getByRole("navigation", { name: "Boards" }).getByRole("link", { name: "Team", exact: true }).click();
  const link = page.getByTestId("team-costs").getByRole("link");
  await expect(link).toHaveText("Type Customer Portal's costs and see its return");
  await link.click();
  await expect(page.getByRole("combobox", { name: "Team" })).toHaveText("Customer Portal");
  await expect(page.getByTestId("tile-cost")).toContainText("Cost, break-even and return · Customer Portal");
  const form = page.getByTestId("cost-form");
  await expect(form.getByRole("heading", { name: "Costs for Customer Portal, this month" })).toBeVisible();
  await expect(form.getByRole("group")).toHaveCount(1);
  await expect(form.getByTestId("cost-status")).toHaveText("Counted in the cost and the return.");
  await expectNoA11yIssues(page);
  await page.screenshot({ path: test.info().outputPath("b5b-costs-on-value.png"), fullPage: true });

  await page.getByRole("combobox", { name: "Team" }).click();
  await page.getByRole("option", { name: "All teams", exact: true }).click();
  await expect(form.getByRole("heading", { name: "Costs per team, this month" })).toBeVisible();
  // Many teams fold to one line each, with the status in words still showing (decision 226).
  const teams = form.getByTestId("cost-team");
  expect(await teams.count()).toBeGreaterThan(1);
  await expect(form.getByTestId("cost-counted")).toContainText(/^\d+ of \d+ teams counted\. Open a team to type its costs\.$/);
  await expect(teams.first().getByTestId("cost-status")).toBeVisible();
  const seats = teams.first().getByLabel("Paid seats", { exact: true });
  await expect(seats).toBeHidden();
  await teams.first().locator("summary").click();
  await expect(seats).toBeVisible();
  await expectNoA11yIssues(page);
  await page.screenshot({ path: test.info().outputPath("b5b-costs-folded.png"), fullPage: true });
});
