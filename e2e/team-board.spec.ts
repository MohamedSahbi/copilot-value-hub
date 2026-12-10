import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Step B2: the team lead's board, `/team` (ADR-0038, ADR-0043, ADR-0044). Test data: test-data/team-board/.

async function noSeriousIssues(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const serious = violations.filter((v) => v.impact === "moderate" || v.impact === "serious" || v.impact === "critical");
  expect(serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
}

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
  const own = await page.getByRole("link", { name: "Load your own files" }).boundingBox();
  const demo = await page.getByRole("button", { name: "Try the demo" }).boundingBox();
  expect(own!.x).toBeLessThan(demo!.x);
  await noSeriousIssues(page);
  expect(errors).toEqual([]);
});

test("Try the demo fills the board in place: movement, funnel, playbook cards and GitHub's terms", async ({ page }) => {
  await page.goto("/#/team");
  await page.getByRole("button", { name: "Try the demo" }).click();
  await expect(page).toHaveURL(/#\/team$/);
  await expect(page.getByRole("region", { name: "Demo" })).toBeVisible();
  // Opens on the first team alphabetically; the combined row is last (AT-13).
  await expect(page.getByRole("combobox", { name: "Team" })).toHaveText("Cloud Automation");
  await expect(page.getByTestId("movement-headline")).toHaveText("Median phase: Pair at baseline, Delegate now");
  await expect(page.getByTestId("combined-note")).toHaveText("2 teams under 5 people are combined. Change in Settings.");
  await expect(page.getByTestId("no-signals")).toBeVisible();
  // The demo's delivery rows fill "Time to first review, with PR size" (O1).
  await expect(page.getByTestId("first-review")).toContainText("1.9 hours");
  await expect(page.getByTestId("pr-size")).toContainText("56 lines");
  await noSeriousIssues(page);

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
  await noSeriousIssues(page);

  // A row under N shows no number (AT-02): 4 of the 5 combined people use Copilot.
  await page.getByRole("combobox", { name: "Team" }).click();
  await page.getByRole("option", { name: /^Small teams combined/ }).click();
  await expect(page.getByRole("region", { name: "Movement between phases" })).toContainText("Not enough data");
  await expect(page.getByRole("region", { name: "Who has started" })).toContainText("Not enough data");
  // The hidden count never shows, not even in the "Not enough data" line (PR #51 review round 2).
  for (const name of ["Movement between phases", "Who has started", "Ready for a next step"]) await expect(page.getByRole("region", { name })).not.toContainText("4 people");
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
  await noSeriousIssues(page);
});

test("the Osprey test data: baseline from the first file, movement, ready for a next step and one card", async ({ page }) => {
  await loadThenOpenTeam(page, ["test-data/adapter-layer/team-pack-osprey-profiles.json", "test-data/team-board/usage-osprey-september.ndjson", "test-data/team-board/usage-osprey-october-november.ndjson"]);
  await expect(page.getByTestId("movement-headline")).toHaveText("Median phase: Assist at baseline, Pair now");
  await expect(page.getByText("Baseline: 28 Aug 2026 to 24 Sept 2026")).toBeVisible();
  await expect(page.getByText("Pair or higher (phase 2+): 2 of 5 at baseline, 3 of 5 now.")).toBeVisible();
  await expect(page.getByTestId("ready")).toContainText("3 of 5 (60%)");
  await expect(page.getByTestId("playbook-card")).toHaveCount(1);
  await expect(page.getByTestId("playbook-card")).toContainText("Show what's new every two weeks");
  await noSeriousIssues(page);
});

test("profiles without the usage export: the board says which file fills it", async ({ page }) => {
  await loadThenOpenTeam(page, ["test-data/adapter-layer/team-pack-osprey-profiles.json"]);
  await expect(page.getByRole("heading", { name: "Load the usage export to fill this board" })).toBeVisible();
  const review = page.getByRole("region", { name: "Time to first review, with PR size" });
  await expect(review).toContainText("No delivery data for this team yet.");
  await expect(review.getByTestId("delivery-kit")).toBeVisible();
});
