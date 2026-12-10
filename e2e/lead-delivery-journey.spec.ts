import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// A team lead's path with the delivery file (step O1, consistency rule of 9 Dec): arrive on the team board, find the
// kit on the tile it fills, load the file in Files and data, see the numbers, leave, and come back with nothing lost.
// Test data: test-data/delivery-data/.

async function noSeriousIssues(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.filter((v) => v.impact !== "minor").map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

async function load(page: Page, file: string) {
  await page.locator('input[type="file"]').first().setInputFiles(file);
  const offer = page.getByRole("alertdialog");
  await expect(offer.or(page.getByText(file.split("/").pop()!).first()).first()).toBeVisible();
  if (await offer.isVisible()) await offer.getByRole("button").first().click();
  await expect(page.getByText(file.split("/").pop()!).first()).toBeVisible();
}

async function openTeam(page: Page) {
  await page.getByRole("link", { name: "Copilot Value Hub" }).click();
  await page.getByRole("link", { name: /How is my team doing\?/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("How is my team doing?");
}

test("a team lead gets the delivery kit on the tile, loads the file, sees review time and PR size, leaves and comes back", async ({ page, request }, testInfo) => {
  // Arrive: the team and its usage are loaded, the delivery file is not yet.
  await page.goto("/#/explore");
  await load(page, "test-data/adapter-layer/team-pack-osprey-profiles.json");
  await load(page, "test-data/team-board/usage-osprey-september.ndjson");
  await openTeam(page);
  const tile = page.getByRole("region", { name: "Time to first review, with PR size" });
  await expect(tile).toContainText("No delivery data for this team yet.");

  // The kit is offered where it is needed: the skill's two files and the template, each one a download that exists.
  const kit = tile.getByTestId("delivery-kit");
  for (const name of ["SKILL.md", "make-delivery-file.mjs", "delivery file template"]) {
    const href = await kit.getByRole("link", { name }).getAttribute("href");
    expect((await request.get(href!)).ok()).toBe(true);
  }
  await noSeriousIssues(page);
  await testInfo.attach("1-tile-before.png", { body: await tile.screenshot(), contentType: "image/png" });

  // Act: load the file where every file loads, with the same words the tile used.
  await page.getByRole("link", { name: "Files and data" }).last().click();
  await load(page, "test-data/delivery-data/delivery-osprey.csv");
  await expect(page.getByTestId("delivery-loaded")).toContainText("Loaded: delivery data for 1 team, 6 weeks.");
  await openTeam(page);
  await expect(tile).toContainText("4 weeks, 2 Nov 2026 to 29 Nov 2026: 26 merged PRs.");
  await expect(page.getByTestId("first-review")).toContainText("8 hours median");
  await expect(page.getByTestId("first-review")).toContainText("1 PR in 10 waits 35 hours or more (p90).");
  await expect(page.getByTestId("pr-size")).toContainText("160 lines changed, median");
  await expect(page.getByTestId("pr-size")).toContainText("650 lines or more");
  await noSeriousIssues(page);
  await testInfo.attach("2-tile-filled.png", { body: await tile.screenshot(), contentType: "image/png" });

  // Leave for another board and come back from the menu: the numbers are still there.
  const menu = page.getByRole("navigation", { name: "Boards" });
  await menu.getByRole("link", { name: "Me", exact: true }).click();
  await menu.getByRole("link", { name: "Team", exact: true }).click();
  await expect(page.getByTestId("first-review")).toContainText("8 hours median");

  // Under 20 merged PRs, review time says why it shows no number; PR size still shows.
  await page.getByRole("link", { name: "Files and data" }).last().click();
  await page.getByRole("button", { name: "Remove delivery data" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Remove" }).click();
  await expect(page.getByTestId("delivery-loaded")).toContainText("None loaded.");
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await load(page, "test-data/delivery-data/delivery-osprey-few-prs.csv");
  await openTeam(page);
  await expect(page.getByTestId("first-review")).toContainText("Not enough data. Fewer than 20 merged PRs in the 4 weeks");
  await expect(page.getByTestId("pr-size")).toContainText("105 lines");
  await testInfo.attach("3-tile-few-prs.png", { body: await tile.screenshot(), contentType: "image/png" });
});
