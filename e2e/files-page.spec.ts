import { expect, test } from "@playwright/test";
import { showEveryTeam, costsOn, saveKeptPack, inviteToExplore, openCostForm, openFilesAndData, demoFromLanding } from "./demo";
import { expectNoA11yIssues } from "./a11y";

// Cost on, as before B3a made it off by default (ADR-0040).
test.beforeEach(({ page }) => costsOn(page));

// The app opens empty, on a landing page; the demo is a choice, not the starting point.
const DIR = "test-data/landing-and-demo/";
const FILES = ["profile-kite-dev-sample.json", "profile-wren-dev-sample.json", "profile-lark-lead-sample.json", "usage-team-heron.ndjson"].map((f) => DIR + f);

test("the app opens empty on a landing page with no invented teams, and no accessibility issues", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/#/explore");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("What is GitHub Copilot worth");
  await expect(page.getByRole("tab")).toHaveCount(0);
  await expect(page.getByText("Customer Portal")).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Try the demo" })).toBeVisible();
  await expectNoA11yIssues(page);
  expect(errors).toEqual([]);
});

test("the demo opens the team board, filled, and can be left again", async ({ page }) => {
  await page.goto("/#/explore");
  await page.getByRole("button", { name: "Try the demo" }).click();
  // The Team board tab is gone (B5b): the demo opens /team, the lead's board.
  await expect(page).toHaveURL(/#\/team$/);
  const bar = page.getByRole("region", { name: "Demo" });
  await expect(bar).toContainText("These teams and people are invented.");
  await expect(page.getByRole("combobox", { name: "Team" })).toHaveText("Customer Portal");
  await expectNoA11yIssues(page);

  await bar.getByRole("button", { name: "Leave the demo" }).click();
  await expect(bar).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Try the demo" })).toBeVisible();
});

test("files picked on the landing page load straight into Files & data, without the demo", async ({ page }) => {
  await page.goto("/#/explore");
  await page.locator('input[type="file"]').setInputFiles(FILES);
  await expect(page.getByRole("tab", { name: "Files & data" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tab", { name: "Files & data" })).toBeFocused();
  await expect(page.getByRole("heading", { name: /^Profiles/ })).toContainText("(3)");
  await expect(page.getByRole("region", { name: "Demo" })).toHaveCount(0);
  await page.getByRole("navigation", { name: "Boards" }).getByRole("link", { name: "Team", exact: true }).click();
  // Team Heron has 3 people, under the default of 5: no team numbers show (ADR-0044).
  await expect(page.getByRole("main")).toContainText("No team to show yet");
  await expect(page.getByRole("main")).not.toContainText("Customer Portal");
});

test("the landing page's choices open Where am I with AI? and the Circle setup", async ({ page }) => {
  await page.goto("/#/explore");
  await page.getByRole("button", { name: "Answer six questions" }).click();
  await expect(page).toHaveURL(/#\/me$/);
  await expect(page.getByRole("heading", { level: 1, name: "Where am I with AI?" })).toBeVisible();

  await page.goto("/#/explore");

  await page.getByRole("button", { name: "Set up your Circle" }).click();
  await expect(page.getByRole("tab", { name: "Settings" })).toHaveAttribute("aria-selected", "true");
  await page.getByLabel("Circle name").fill("Heron Circle");
  await page.getByLabel("Circle name").blur();
  await page.reload();
  await expect(page.getByRole("main")).toContainText("This browser is set up for the Circle Heron Circle.");
  await expect(page.getByRole("button", { name: "Open your Circle" })).toBeVisible();
});

test("an invite opens Where am I with AI?; the empty team board still offers the demo", async ({ page }) => {
  await inviteToExplore(page, "circle=Heron&view=team");
  await page.getByRole("navigation", { name: "Boards" }).getByRole("link", { name: "Team", exact: true }).click();
  await page.getByRole("button", { name: "Try the demo" }).first().click();
  await expect(page.getByRole("region", { name: "Demo" })).toBeVisible();
});

test("leaving the demo keeps your own files and the tabs, with focus on the open tab", async ({ page }) => {
  await page.goto("/#/explore");
  await demoFromLanding(page);
  await openFilesAndData(page);
  await page.locator('input[type="file"]').setInputFiles(FILES[0]);
  await expect(page.getByRole("heading", { name: /^Profiles/ })).toContainText(/\(21\)/);
  await page.getByRole("region", { name: "Demo" }).getByRole("button", { name: "Leave the demo" }).click();
  await expect(page.getByRole("region", { name: "Demo" })).toHaveCount(0);
  await expect(page.getByRole("tab", { name: "Files & data" })).toBeFocused();
  await expect(page.getByRole("heading", { name: /^Profiles/ })).toContainText(/\(1\)/);
  await expect(page.getByRole("tabpanel")).not.toContainText("Customer Portal");
});

test("the demo brings invented costs, so /value shows the cost and the return and the form holds them", async ({ page }) => {
  await page.goto("/#/explore");
  await demoFromLanding(page);
  await openCostForm(page);
  await expect(page.getByLabel("Currency label")).toHaveValue("EUR");
  await expect(page.getByRole("group", { name: /Customer Portal/ }).getByLabel("Paid seats", { exact: true })).toHaveValue("6");
  await expect(page.getByTestId("tile-cost")).toContainText("This month costs");
  await expectNoA11yIssues(page);
});

test("a team pack saved during the demo holds only your own data, and leaving keeps the costs you typed", async ({ page }) => {
  await page.goto("/#/explore");
  await demoFromLanding(page);
  await openFilesAndData(page);
  // With only the demo, the dialog opens and says why there is nothing to save (no unexplained disabled button).
  await page.getByRole("button", { name: "Save team pack" }).click();
  const dialog = page.getByRole("dialog", { name: "Save team pack" });
  await expect(dialog.getByTestId("pack-empty")).toContainText("never holds the demo's invented people");
  await expect(dialog.getByRole("button", { name: "Save pack to keep" })).toBeDisabled();
  await expect(dialog.getByRole("button", { name: "Save copy to send on" })).toBeDisabled();
  await expectNoA11yIssues(page, '[role="dialog"]');
  await page.keyboard.press("Escape");
  await page.locator('input[type="file"]').setInputFiles(FILES.slice(0, 3));
  await expect(page.getByTestId("demo-export-note")).toContainText("left out of the team pack and the CSV export");
  await showEveryTeam(page);

  await openCostForm(page);
  const heron = page.getByRole("group", { name: /Team Heron/ });
  await heron.getByLabel("Paid seats", { exact: true }).fill("3");
  await heron.getByLabel("Paid seats", { exact: true }).blur();

  await openFilesAndData(page);
  const [download] = await Promise.all([page.waitForEvent("download"), saveKeptPack(page)]);
  const pack = JSON.parse(await (await download.createReadStream()).toArray().then((b) => Buffer.concat(b).toString("utf8"))) as {
    profiles: { handle?: string }[]; metrics: unknown[]; costs?: { currency: string; teams: Record<string, unknown> };
  };
  expect(pack.profiles.map((p) => p.handle).sort()).toEqual(["kite-dev-sample", "lark-lead-sample", "wren-dev-sample"]);
  expect(pack.metrics).toEqual([]);
  expect(Object.keys(pack.costs?.teams ?? {})).toEqual(["Team Heron"]);

  const [csvFile] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export CSV" }).click()]);
  const csv = await (await csvFile.createReadStream()).toArray().then((b) => Buffer.concat(b).toString("utf8"));
  const lines = csv.trim().split(/\r?\n/);
  expect(lines).toHaveLength(4);
  expect(csv).toContain("Team Heron");
  expect(csv).not.toMatch(/Customer Portal|dev-tomas-sample|Lucie/);
  // A code for each person, never a handle or name (ADR-0045).
  expect(lines[0]).toMatch(/^code,/);
  expect(csv).not.toMatch(/kite-dev-sample|wren-dev-sample|lark-lead-sample/);

  await page.getByRole("region", { name: "Demo" }).getByRole("button", { name: "Leave the demo" }).click();
  await openCostForm(page);
  await expect(page.getByRole("group", { name: /Team Heron/ }).getByLabel("Paid seats", { exact: true })).toHaveValue("3");
  await expect(page.getByRole("group", { name: /Customer Portal/ })).toHaveCount(0);
});

test("a team pack in another currency loaded during the demo asks nothing: the demo's EUR is not yours", async ({ page }) => {
  await page.goto("/#/explore");
  await demoFromLanding(page);
  await openFilesAndData(page);
  await page.locator('input[type="file"]').setInputFiles("test-data/numbers-and-privacy/team-pack-costs-only-usd.json");
  await expect(page.getByText(/Loaded costs for Tools Connectivity/).first()).toBeAttached();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await openCostForm(page);
  await expect(page.getByLabel("Currency label")).toHaveValue("USD");
});
