import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { expectNoA11yIssues } from "./a11y";
import { openDemo, inviteToExplore } from "./demo";

// Step B3c: a developer shares their latest result with their lead (a tick each time), the lead sees counts on /team,
// picks a typical developer cost on Investment, and /value marks the return Estimated. Test data: test-data/cost-and-sharing/.
const DIR = "test-data/cost-and-sharing";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
});

test("a developer shares their result with their lead only when they tick it, each time", async ({ page }) => {
  // Arrive: the lead's invite, then the developer's own profile file with two results.
  await inviteToExplore(page, "circle=Harbour&view=team&min=5&cost=1");
  await openDemo(page);
  await page.getByRole("tab", { name: "Profile & tips" }).click();
  await page.locator('input[type="file"]').first().setInputFiles("test-data/me-quick-pass/profile-dev-kite-two-results.json");
  await page.getByRole("alertdialog", { name: "Is this you?" }).getByRole("button", { name: "Yes, it's mine" }).click();

  // Act: the tick is there, unticked, and names exactly what would go.
  await page.getByRole("button", { name: "Download profile file" }).click();
  const dialog = page.getByRole("dialog", { name: "What your profile file holds" });
  const tick = dialog.getByRole("checkbox", { name: /Share my latest result with my lead/ });
  await expect(tick).not.toBeChecked();
  await expect(dialog.getByTestId("share-result")).toContainText("Go agentic, Fluency stage Explorer (30 Nov 2026)");
  await expect(dialog.getByTestId("share-result")).toContainText("never who, and only once 5 or more have shared");
  await tick.check();
  await page.mouse.move(0, 0);
  await expectNoA11yIssues(page, '[role="dialog"]');
  await page.screenshot({ path: test.info().outputPath("b3c-1-share-tick.png") });
  const [shared] = await Promise.all([page.waitForEvent("download"), dialog.getByRole("button", { name: "Download", exact: true }).click()]);
  const file = JSON.parse(readFileSync((await shared.path())!, "utf8")) as { profile: Record<string, unknown> };
  expect(file.profile.sharedResult).toEqual({ date: "2026-11-30", quadrant: "agentic", stage: "Explorer" });

  // Come back: the next download asks again, and unticked the file holds no shared result.
  await page.getByRole("button", { name: "Download profile file" }).click();
  await expect(tick).not.toBeChecked();
  const [again] = await Promise.all([page.waitForEvent("download"), dialog.getByRole("button", { name: "Download", exact: true }).click()]);
  const second = JSON.parse(readFileSync((await again.path())!, "utf8")) as { profile: Record<string, unknown> };
  expect(second.profile).not.toHaveProperty("sharedResult");
});

test("a lead sees counts of shared results, picks a typical developer cost, and /value says Estimated", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  // Arrive: the pack the lead keeps. Five people shared their result; the team has no hourly cost typed.
  await page.goto("/#/explore");
  await page.locator('input[type="file"]').first().setInputFiles(`${DIR}/team-pack-harbour-shared-results.json`);
  await expect(page.getByRole("heading", { name: /^Profiles/ })).toContainText("(5)");

  // /team: counts per result, never names.
  await page.getByRole("link", { name: "Team", exact: true }).click();
  const tile = page.getByTestId("tile-shared-results");
  await expect(tile).toContainText("5 of 5 people in this team shared");
  await expect(tile.getByRole("row", { name: "Go agentic 2" })).toBeVisible();
  await expect(tile.getByRole("row", { name: "Lead and orchestrate 1" })).toBeVisible();
  await expect(tile).toContainText("AI Fluency stage: Strategist 1 · Collaborator 2 · Explorer 2");
  for (const name of ["Pine", "Moss", "Fern", "Reed", "Sage"]) await expect(tile).not.toContainText(name);
  await expectNoA11yIssues(page);
  await tile.screenshot({ path: test.info().outputPath("b3c-2-team-shared-results.png") });

  // Investment: nothing picked until the lead picks; one band fills Osprey's empty hourly cost.
  await page.goto("/#/explore");
  await page.getByRole("tab", { name: "Investment" }).click();
  const bands = page.getByTestId("cost-bands");
  await expect(bands.getByRole("button", { pressed: true })).toHaveCount(0);
  await bands.getByRole("button", { name: "90,000 EUR a year · 56 an hour" }).click();
  const osprey = page.getByRole("group", { name: /Osprey/ });
  await expect(osprey.getByLabel("Hourly cost")).toHaveValue("56");
  await expect(osprey.getByText("from the 90,000 EUR a year band")).toBeVisible();
  await expectNoA11yIssues(page);
  await page.getByText("Costs per team, this month").screenshot({ path: test.info().outputPath("b3c-3-bands-summary.png") });
  await bands.screenshot({ path: test.info().outputPath("b3c-3-cost-bands.png") });

  // /value: the cost card names the band and is labelled Estimated; a way back to Investment.
  await page.getByRole("link", { name: "Value", exact: true }).click();
  const cost = page.getByTestId("tile-cost");
  await expect(cost).toContainText("Estimated");
  await expect(page.getByTestId("cost-band")).toContainText("Osprey (90,000 EUR a year band)");
  await expect(cost.getByRole("link", { name: "Type or change costs on Investment" })).toBeVisible();
  // Cost and return side by side (decision 216): the return shows once the share is set.
  await expect(page.getByTestId("roi-none")).toContainText("Set the share below to see the return");
  await cost.getByRole("button", { name: "50%" }).click();
  await expect(page.getByTestId("roi")).toHaveText(/^about [+−]?\d+%$/);
  await expect(page.getByTestId("roi-range")).toContainText("100 EUR spent brings back about");
  await cost.screenshot({ path: test.info().outputPath("b3c-4-value-cost.png") });
  expect(errors).toEqual([]);
});
