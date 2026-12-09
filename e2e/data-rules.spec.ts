import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { openDemo } from "./demo";

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

async function noSeriousIssues(page: Page, selector?: string) {
  const builder = new AxeBuilder({ page }).withTags(WCAG);
  const { violations } = await (selector ? builder.include(selector) : builder).analyze();
  const serious = violations.filter((v) => v.impact === "moderate" || v.impact === "serious" || v.impact === "critical");
  expect(serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
});

test("usage rows that don't match are listed, and the lead pairs them by hand (ADR-0021)", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/#/?circle=Sample&view=person");
  await openDemo(page);
  await page.getByRole("tab", { name: "Files & data" }).click();

  // Synthetic usage export: one sample handle in capitals, one with an EMU-style ending, one stranger, one broken line.
  const ndjson = [
    { user_login: "TBROZ", day: "2026-11-02", user_initiated_interaction_count: 3 },
    { user_login: "lvesela_acme", day: "2026-11-02", used_chat: true },
    { user_login: "zz-ghost", day: "2026-11-02", used_agent: true },
  ].map((l) => JSON.stringify(l)).join("\n") + "\nnot json\n";
  await page.locator('input[type="file"]').setInputFiles({ name: "usage.ndjson", mimeType: "application/x-ndjson", buffer: Buffer.from(ndjson) });

  await expect(page.getByRole("note")).toContainText("usage.ndjson: 1 line skipped: 1 not JSON");
  const match = page.getByRole("region", { name: "Match usage data to profiles" });
  await expect(match.getByRole("heading", { name: /Unmatched usage rows/ })).toContainText("(2)");

  await match.getByLabel("Handle ending to remove").fill("_ACME");
  await match.getByLabel("Handle ending to remove").press("Enter");
  await expect(match.getByRole("heading", { name: /Unmatched usage rows/ })).toContainText("(1)");

  await match.getByRole("combobox", { name: "Pair zz-ghost with a profile" }).click();
  await page.getByRole("option").first().click();
  await expect(match.getByRole("heading", { name: /Unmatched usage rows/ })).toContainText("(0)");
  await expect(match.getByText("Every usage row matches a profile.")).toBeVisible();
  await expect(match.getByRole("button", { name: "Remove pair for zz-ghost" })).toBeVisible();

  await noSeriousIssues(page, "#match-h");
  await noSeriousIssues(page);
  expect(errors).toEqual([]);
});

test("team-level 'No profile of yours yet' on Profile & tips has no moderate, serious or critical accessibility issues", async ({ page }) => {
  await page.goto("/#/explore");
  await openDemo(page);
  await page.getByRole("tab", { name: "Profile & tips" }).click();
  await expect(page.getByText("No profile of yours yet")).toBeVisible();
  await noSeriousIssues(page);
});

test("hide teams with fewer than N people: 5 by default, travels in the invite and is told to members (ADR-0044)", async ({ page }) => {
  await page.goto("/#/explore");
  await openDemo(page);
  await page.getByRole("tab", { name: "Settings" }).click();
  const circle = page.getByRole("region", { name: "Your Circle" });
  await circle.getByLabel("Circle name").fill("Platform");
  await circle.getByLabel("Circle name").blur();
  await expect(circle.getByLabel("Invite link")).toHaveValue(/min=5$/);
  await expect(circle).toContainText("Teams with fewer than 5 people are not shown on their own: they are combined with other small teams.");

  await circle.getByRole("combobox", { name: "Hide teams with fewer than 5 people" }).click();
  await page.getByRole("option", { name: "3 people" }).click();
  await expect(circle.getByLabel("Invite link")).toHaveValue(/min=3$/);
  await expect(circle.getByRole("combobox", { name: "Hide teams with fewer than 3 people" })).toBeVisible();
  await noSeriousIssues(page);

  await page.goto("about:blank");
  await page.goto("/#/?circle=Platform&view=team&min=1");
  await openDemo(page);
  await expect(page.getByRole("region", { name: "Who sees your answers" })).toContainText("If you're the only one in your team, the team average is your own answers.");
});

test("small teams are combined into one row that can't be picked in the Team filter, and show on their own once N is lowered (ADR-0044)", async ({ page }) => {
  // The sample Circle: Customer Portal, Fleet Insights and Cloud Automation have 5 people each; Tools Connectivity 3 and Data Platform 2.
  await page.goto("/#/explore");
  await openDemo(page);
  const heat = page.getByRole("region", { name: "Score by team" });
  await expect(page.getByTestId("combined-note")).toHaveText("2 teams under 5 people are combined. Change in Settings.");
  const combined = heat.getByRole("rowheader", { name: /Small teams combined/ });
  await expect(combined).toContainText("Small teams combined (2 teams, 5 people)");
  await expect(combined).toContainText("Data Platform, Tools Connectivity");
  await expect(heat.getByRole("rowheader")).toHaveCount(4);
  await expect(page.getByText("20 of 20 responses")).toBeVisible();
  await page.getByRole("combobox", { name: "Team" }).click();
  await expect(page.getByRole("option", { name: "Customer Portal" })).toBeVisible();
  await expect(page.getByRole("option", { name: "Data Platform" })).toHaveCount(0);
  await expect(page.getByRole("option", { name: /Small teams combined/ })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("region", { name: "Voices" }).getByText("Small teams combined").first()).toBeVisible();
  await noSeriousIssues(page);

  await page.getByRole("tab", { name: "Settings" }).click();
  await page.getByRole("combobox", { name: "Hide teams with fewer than 5 people" }).click();
  await page.getByRole("option", { name: "1 (show every team, even a team of 1)" }).click();
  await page.getByRole("tab", { name: "Team board" }).click();
  await expect(page.getByTestId("combined-note")).toHaveCount(0);
  const row = heat.getByRole("rowheader", { name: /Data Platform/ });
  await expect(row).toContainText("2 people");
  await expect(row).toContainText("Low confidence");
});

test("a whole Circle under N shows only the empty state, with no total and no combined row (ADR-0044)", async ({ page }) => {
  await page.goto("/#/explore");
  await page.locator('input[type="file"]').first().setInputFiles("test-data/small-teams/circle-two-teams-of-two.json");
  await page.getByRole("tab", { name: "Team board" }).click();
  await expect(page.getByText("Fewer than 5 people have shared so far")).toBeVisible();
  await expect(page.getByText(/responses · overall/)).toHaveCount(0);
  await expect(page.getByTestId("combined-row")).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Score by team" })).toHaveCount(0);
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
  await noSeriousIssues(page);
});

test("at team level, narrowing a team to one person by role shows no score at all (ADR-0010, ADR-0032)", async ({ page }) => {
  // The sample Circle: Fleet Insights has one engineering manager among 5 people.
  await page.goto("/#/explore");
  await openDemo(page);
  await page.getByRole("combobox", { name: "Team" }).click();
  await page.getByRole("option", { name: "Fleet Insights" }).click();
  await page.getByRole("combobox", { name: "Role" }).click();
  await page.getByRole("option", { name: "Engineering manager" }).click();
  await expect(page.getByText(/This view needs at least \d people/)).toBeVisible();
  await expect(page.getByText(/responses · overall –$/)).toBeVisible();
  await expect(page.getByText(/Low confidence/)).toHaveCount(0);
});

test("the lead lists direct reports: who shared, who we wait for, files from outside (ADR-0033)", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/#/explore");
  await openDemo(page);
  await page.getByRole("tab", { name: "Settings" }).click();
  const circle = page.getByRole("region", { name: "Your Circle" });
  await circle.getByLabel("You (the lead)").fill("@TBroz");
  await circle.getByLabel("Your direct reports").fill("lvesela, mholub\nnobody-yet <b>");
  await circle.getByLabel("Your direct reports").blur();
  await expect(circle.getByText("Not GitHub handles or work emails, left out: <b>.")).toBeVisible();
  await circle.getByRole("switch", { name: "Count my own answers in the team average" }).click();
  await noSeriousIssues(page, "#circle-h");

  await page.getByRole("tab", { name: "Team board" }).click();
  await expect(page.getByTestId("circle-count")).toContainText("2 of 3 direct reports shared.");
  await expect(page.getByTestId("circle-count")).toContainText("Your own answers are left out");

  await page.getByRole("tab", { name: "Files & data" }).click();
  await expect(page.getByTestId("waiting-for")).toContainText("Waiting for: nobody-yet");
  await expect(page.getByRole("rowheader", { name: /Tomáš Brož/ })).toContainText("Lead");
  await expect(page.getByText("Not in your Circle").first()).toBeVisible();
  await page.getByRole("button", { name: "Add to Circle: akrejci" }).click();
  await expect(page.getByTestId("waiting-for")).toContainText("3 of 4");
  await noSeriousIssues(page);

  // The lead is remembered, the list of reports is not.
  await page.reload();
  await openDemo(page);
  await page.getByRole("tab", { name: "Settings" }).click();
  await expect(circle.getByLabel("You (the lead)")).toHaveValue("tbroz");
  await expect(circle.getByLabel("Your direct reports")).toHaveValue("");
  expect(await page.evaluate(() => localStorage.getItem("cvh:settings"))).not.toContain("lvesela");
  expect(errors).toEqual([]);
});

test("the lead's handle and the Self-assessment handle prefill each other (PR #20 review)", async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.getItem("seeded")) { localStorage.setItem("cvh:handle", "ana-dev"); sessionStorage.setItem("seeded", "1"); } });
  await page.goto("/#/explore");
  await openDemo(page);
  await page.getByRole("tab", { name: "Settings" }).click();
  const circle = page.getByRole("region", { name: "Your Circle" });
  await circle.getByRole("button", { name: "Use ana-dev, the handle from your Self-assessment" }).click();
  await expect(circle.getByLabel("You (the lead)")).toHaveValue("ana-dev");
  await noSeriousIssues(page, "#circle-h");

  // The other way: a browser with no saved handle remembers the lead's for the Self-assessment.
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await openDemo(page);
  await page.getByRole("tab", { name: "Settings" }).click();
  await circle.getByLabel("You (the lead)").fill("lee-lead");
  await circle.getByLabel("You (the lead)").blur();
  expect(await page.evaluate(() => localStorage.getItem("cvh:handle"))).toBe("lee-lead");
});

test("a page with no Circle is offered the one the loaded profile files were shared with; a Circle already set is kept", async ({ page }) => {
  const files = ["1", "2"].map((n) => `test-data/small-teams/profile-disputes-${n}-shared-at-5.json`);
  await page.goto("/#/explore");
  await page.locator('input[type="file"]').first().setInputFiles(files);
  const dialog = page.getByRole("alertdialog", { name: 'Use the Circle "Payments"?' });
  await expect(dialog).toContainText("team level, teams with fewer than 5 people hidden");
  await expect(dialog).toContainText('Your team: "Disputes".');
  // Axe reads colours mid fade-in as too light: wait for the dialog to finish opening.
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));
  await noSeriousIssues(page);
  await dialog.getByRole("button", { name: "Use Payments" }).click();
  await page.getByRole("tab", { name: "Settings" }).click();
  const circle = page.getByRole("region", { name: "Your Circle" });
  await expect(circle.getByLabel("Circle name")).toHaveValue("Payments");
  await expect(circle.getByRole("combobox", { name: "Hide teams with fewer than 5 people" })).toBeVisible();
});

test("Not now leaves Settings as they were", async ({ page }) => {
  await page.goto("/#/explore");
  await page.locator('input[type="file"]').first().setInputFiles(["1", "2"].map((n) => `test-data/small-teams/profile-disputes-${n}-shared-at-5.json`));
  await page.getByRole("alertdialog", { name: 'Use the Circle "Payments"?' }).getByRole("button", { name: "Not now" }).click();
  await page.getByRole("tab", { name: "Settings" }).click();
  await expect(page.getByRole("region", { name: "Your Circle" }).getByLabel("Circle name")).toHaveValue("");
});

test("a Circle already set is never changed by a loaded profile file", async ({ page }) => {
  const files = ["1", "2"].map((n) => `test-data/small-teams/profile-disputes-${n}-shared-at-5.json`);
  await page.goto("/#/explore");
  await page.getByRole("button", { name: "Set up your Circle" }).click();
  await page.getByRole("region", { name: "Your Circle" }).getByLabel("Circle name").fill("Mine");
  await page.getByRole("region", { name: "Your Circle" }).getByLabel("Circle name").blur();
  await page.getByRole("tab", { name: "Files & data" }).click();
  await page.locator('input[type="file"]').first().setInputFiles(files);
  await expect(page.getByRole("heading", { name: /^Profiles/ })).toContainText("(2)");
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await page.getByRole("tab", { name: "Settings" }).click();
  await expect(page.getByRole("region", { name: "Your Circle" }).getByLabel("Circle name")).toHaveValue("Mine");
});
