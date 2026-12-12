import { expect, test, type Page } from "@playwright/test";
import { expectNoA11yIssues } from "./a11y";

// Step B5b: a team lead's whole path on `/team` with the team's "More questions" answers (ADR-0057; AGENTS.md,
// Consistency): arrive with nothing loaded, try the demo, load the team pack, read how people find it and their words
// without a name, switch to a team with too few answers, follow the next step to the developers' page, come back.
// Test data: test-data/team-answers/.

const PACK = "test-data/team-answers/team-pack-lakeside-more-questions.json";

async function openTeam(page: Page) {
  await page.getByRole("link", { name: "Team", exact: true }).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("How is my team doing?");
}

test("a team lead reads how the team finds AI, in counts from 5 people and words without a name", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  // Arrive: nothing is loaded, so the board offers the demo.
  await page.goto("/#/team");
  await page.getByRole("button", { name: "Try the demo" }).click();
  // A first-time note says how to read every card (B5c); the lead's own answers count by default, so no "left out".
  await expect(page.getByTestId("team-how-to-read")).toContainText("each number is about the whole team, never one person");
  await expect(page.getByTestId("team-how-to-read")).not.toContainText("left out");
  const find = page.getByRole("region", { name: "How people find it" });
  await expect(find).toContainText("Time saved");
  await expect(find.getByTestId("their-situation")).toContainText("What would help most");
  await page.getByRole("button", { name: "Leave the demo" }).click();

  // Act: load the team pack in Files & data, the page "Load files" opens.
  await page.getByRole("link", { name: "Load files" }).first().click();
  await page.locator('input[type="file"]').first().setInputFiles(PACK);
  const offer = page.getByRole("alertdialog");
  await expect(offer.or(page.getByText("team-pack-lakeside-more-questions.json").first()).first()).toBeVisible();
  if (await offer.isVisible()) await offer.getByRole("button").first().click();
  await openTeam(page);

  // Kestrel: 6 people, 5 answered. Each number as the KPI defines it.
  await expect(find.getByTestId("exp-saved")).toContainText("2–4 hours a week");
  await expect(find.getByTestId("exp-saved")).toContainText("4 of 5 say they save 1 hour or more");
  await expect(find.getByTestId("exp-safe")).toContainText("3 of 5");
  await expect(find.getByTestId("exp-fixing")).toContainText("2 of 5");
  await expect(find.getByTestId("exp-learning")).toContainText("Under 1 hour a week");
  const situation = find.getByTestId("their-situation");
  await expect(situation.getByTestId("light-month")).toContainText("2 of 5 had a light month");
  await expect(situation).toContainText("Protected time to practise3 of 5");
  // Words without who wrote them: four first, the rest one click away.
  const words = situation.getByTestId("their-words").getByRole("listitem");
  await expect(words).toHaveCount(4);
  await situation.getByRole("button", { name: "Show all 5" }).click();
  await expect(words).toHaveCount(5);
  for (const who of ["Ash", "Birch", "Cedar", "Elm", "Hazel", "ash-dev-sample", "Developer"]) await expect(find).not.toContainText(who);
  await expect(find).toContainText("Definition in Reference: Time saved, Safe to experiment, AI management time, Protected learning time");
  await expectNoA11yIssues(page);
  await page.screenshot({ path: test.info().outputPath("team-lead-1-kestrel.png"), fullPage: true });

  // Wren: 5 people, only 3 answered: no number and no words, and the card says what fills it.
  await page.getByRole("combobox", { name: "Team" }).click();
  await page.getByRole("option", { name: /Wren/ }).click();
  await expect(find.getByTestId("answers-few")).toContainText("(3 so far)");
  await expect(find.getByTestId("their-situation")).toHaveCount(0);
  await expect(page.getByText("Chat explained an old module to me.")).toHaveCount(0);

  // Leave: the card's link goes to the developers' page, where people answer More questions.
  await find.getByRole("link", { name: "Where am I with AI?" }).first().click();
  await expect(page).toHaveURL(/#\/me$/);

  // Come back: the pack is still loaded.
  await openTeam(page);
  await expect(page.getByRole("region", { name: "How people find it" })).toBeVisible();
  expect(errors).toEqual([]);
});
