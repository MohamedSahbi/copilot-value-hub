import { expect, test, type Page } from "@playwright/test";
import { expectNoA11yIssues } from "./a11y";

// Step B2: the team lead's board, `/team` (ADR-0038, ADR-0043, ADR-0044). Test data: test-data/team-board/.

/** Loads files in Files & data, then opens `/team` through the app, so what is loaded stays (it lives in memory). */
async function loadThenOpenTeam(page: Page, files: string[]) {
  await page.goto("/#/explore");
  for (const f of files) {
    await page.locator('input[type="file"]').first().setInputFiles(f);
    // Loading a team pack may ask first (the Circle question or a change of view): answer "Not now" / keep.
    const offer = page.getByRole("alertdialog");
    await expect(offer.or(page.getByRole("heading", { name: /^Profiles/ })).first()).toBeVisible();
    if (await offer.isVisible()) await offer.getByRole("button").first().click();
    await expect(page.getByText(f.split("/").pop()!).first()).toBeVisible();
  }
  await page.getByRole("link", { name: "Copilot Value Hub" }).click();
  await page.getByRole("link", { name: /How is my team doing\?/ }).click();
  const h1 = page.getByRole("heading", { level: 1 });
  await expect(h1).toHaveText("How is my team doing?");
  await expect(h1).toBeFocused();
}

test("with nothing loaded, /team offers your own files first, then the demo, with no accessibility issues", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/#/team");
  await expect(page.getByRole("heading", { name: "Nothing is loaded yet" })).toBeVisible();
  const own = await page.getByRole("link", { name: "Load files" }).boundingBox();
  const demo = await page.getByRole("button", { name: "Try the demo" }).boundingBox();
  expect(own!.x).toBeLessThan(demo!.x);
  await expectNoA11yIssues(page);
  expect(errors).toEqual([]);
});

test("Try the demo fills the board in place: movement, funnel, playbook cards and GitHub's terms", async ({ page }) => {
  await page.goto("/#/team");
  await page.getByRole("button", { name: "Try the demo" }).click();
  await expect(page).toHaveURL(/#\/team$/);
  await expect(page.getByRole("region", { name: "Demo" })).toBeVisible();
  // The demo opens on the first team with a next step, so the board's promise shows at once (Q2, F10).
  await expect(page.getByRole("combobox", { name: "Team" })).toHaveText("Customer Portal");
  await expect(page.getByTestId("playbook-card")).toHaveCount(1);
  await expect(page.getByTestId("tile-movement")).toHaveClass(/bg-muted/);
  await expect(page.getByTestId("combined-note")).toHaveText("2 teams under 5 people are combined. Change in Settings.");
  // A card with nothing to show is not drawn (Q2, F9).
  await expect(page.getByRole("region", { name: "Reuse and community" })).toHaveCount(0);
  await expectNoA11yIssues(page);

  // Teams are alphabetical; the combined row is last (AT-13).
  await page.getByRole("combobox", { name: "Team" }).click();
  await page.getByRole("option", { name: "Cloud Automation" }).click();
  await expect(page.getByTestId("movement-headline")).toHaveText("Median phase: Pair at baseline, Delegate now");
  await expect(page.getByTestId("no-signals")).toBeVisible();
  // "Ready for a next step" has no number here, so the hero says what fills it instead of an empty card.
  await expect(page.getByRole("region", { name: "Ready for a next step" })).toHaveCount(0);
  await expect(page.getByTestId("hero-missing")).toHaveText("Ready for a next step shows once 5 people in this team are engaged (phase 1 or higher).");
  // The demo's delivery rows fill "Time to first review, with PR size" (O1).
  await expect(page.getByTestId("first-review")).toContainText("1.9 hours");
  await expect(page.getByTestId("pr-size")).toContainText("56 lines");
  await expectNoA11yIssues(page);

  await page.getByRole("combobox", { name: "Team" }).click();
  await expect(page.getByRole("option")).toHaveText(["Cloud Automation", "Customer Portal", "Fleet Insights", "Small teams combined (2 teams, 5 people)"]);
  await page.getByRole("option", { name: "Fleet Insights" }).click();
  await expect(page.getByTestId("movement-headline")).toHaveText("Median phase: still Assist (phase 1)");
  await expect(page.getByTestId("playbook-card")).toHaveCount(2);
  await expect(page.getByTestId("playbook-card").nth(1)).toContainText("From GitHub");

  await page.getByRole("switch", { name: "Show in GitHub's terms" }).click();
  const gh = page.getByTestId("github-terms");
  await expect(gh).toContainText("Phase 1 · Code-first");
  await expect(gh).toContainText("GitHub phases, May 2026");
  await expectNoA11yIssues(page);

  // A row under N shows no number (AT-02): 4 of the 5 combined people use Copilot.
  await page.getByRole("combobox", { name: "Team" }).click();
  await page.getByRole("option", { name: /^Small teams combined/ }).click();
  await expect(page.getByRole("region", { name: "Phases: how much work people hand to AI" })).toContainText("Not enough data");
  await expect(page.getByRole("region", { name: "Who has started" })).toContainText("Not enough data");
  // The hidden count never shows, not even in the "Not enough data" line (PR #51 review round 2).
  for (const name of ["Phases: how much work people hand to AI", "Who has started"]) await expect(page.getByRole("region", { name })).not.toContainText("4 people");
  await expect(page.getByTestId("not-started")).toHaveCount(0);

  await page.getByRole("button", { name: "Leave the demo" }).click();
  await expect(page.getByRole("heading", { name: "Nothing is loaded yet" })).toBeVisible();
});

test("in dark mode the filled board has no accessibility issues either", async ({ page }) => {
  // Set before the page opens: switching while it is open runs axe during the colour transition.
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/#/team");
  await page.getByRole("button", { name: "Try the demo" }).click();
  await page.getByRole("combobox", { name: "Team" }).click();
  await page.getByRole("option", { name: "Fleet Insights" }).click();
  await page.getByRole("switch", { name: "Show in GitHub's terms" }).click();
  await expect(page.getByTestId("playbook-card")).toHaveCount(2);
  await expectNoA11yIssues(page);
});

test("the Osprey test data: baseline from the first file, movement, ready for a next step and one card", async ({ page }) => {
  await loadThenOpenTeam(page, ["test-data/adapter-layer/team-pack-osprey-profiles.json", "test-data/team-board/usage-osprey-september.ndjson", "test-data/team-board/usage-osprey-october-november.ndjson"]);
  await expect(page.getByTestId("movement-headline")).toHaveText("Median phase: Assist at baseline, Pair now");
  await expect(page.getByText("Baseline: 28 Aug 2026 to 24 Sept 2026")).toBeVisible();
  await expect(page.getByText("Pair or higher (phase 2+): 2 of 5 at baseline, 3 of 5 now.")).toBeVisible();
  await expect(page.getByTestId("ready")).toContainText("3 of 5 (60%)");
  await expect(page.getByTestId("playbook-card")).toHaveCount(1);
  await expect(page.getByTestId("playbook-card")).toContainText("Show what's new every two weeks");
  await expectNoA11yIssues(page);
});

test("profiles without the usage export: the board says which file fills it", async ({ page }) => {
  await loadThenOpenTeam(page, ["test-data/adapter-layer/team-pack-osprey-profiles.json"]);
  await expect(page.getByRole("heading", { name: "Load the usage export to fill this board" })).toBeVisible();
  const review = page.getByRole("region", { name: "Time to first review, with PR size" });
  await expect(review).toContainText("No delivery data for this team yet.");
  await expect(review.getByTestId("delivery-kit")).toBeVisible();
});
