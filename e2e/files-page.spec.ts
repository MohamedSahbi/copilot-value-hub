import { expect, test, type Page } from "@playwright/test";
import { showEveryTeam, costsOn, saveKeptPack, inviteToFiles, openCostForm, openFilesAndData, openFileSection } from "./demo";
import { expectNoA11yIssues } from "./a11y";

// Cost on, as before B3a made it off by default (ADR-0040).
test.beforeEach(({ page }) => costsOn(page));

// Files & data opens empty, with "Try the demo" beside "Load files" (B5c: the old landing page went with /explore).
const DIR = "test-data/landing-and-demo/";
const FILES = ["profile-kite-dev-sample.json", "profile-wren-dev-sample.json", "profile-lark-lead-sample.json", "usage-team-heron.ndjson"].map((f) => DIR + f);

/** "Try the demo" on Files & data: the page stays and fills with the demo's files. */
async function demoOnFiles(page: Page) {
  await page.goto("/#/files");
  await page.getByRole("button", { name: "Try the demo" }).click();
  await expect(page.getByRole("region", { name: "Demo" })).toBeVisible();
  await openFileSection(page, "Profiles");
  await expect(page.getByRole("heading", { name: /^Profiles/ })).toContainText("(20)");
}

test("Files & data opens empty, names every file it takes, and has no accessibility issues", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/#/files");
  await expect(page.getByRole("heading", { level: 1, name: "Files & data" })).toBeVisible();
  const files = page.getByRole("region", { name: "All files" });
  for (const f of ["Profile files, team packs and CSV exports", "GitHub usage export (NDJSON)", "AI Fluency file", "Delivery file (CSV)", "GitHub repository report (NDJSON)"]) await expect(files.getByRole("rowheader", { name: f })).toBeVisible();
  await expect(files.getByRole("cell", { name: "Not loaded" })).toHaveCount(5);
  await expect(page.getByText("Customer Portal")).toHaveCount(0);
  await expect(page.getByRole("main").getByRole("button", { name: "Try the demo" })).toBeVisible();
  await expectNoA11yIssues(page);
  expect(errors).toEqual([]);
});

test("the demo fills Files & data and every board, and can be left again", async ({ page }) => {
  await demoOnFiles(page);
  const bar = page.getByRole("region", { name: "Demo" });
  await openFileSection(page, "All files");
  await expect(page.getByRole("region", { name: "All files" }).getByRole("cell", { name: "20 profiles" })).toBeVisible();
  // Once something is loaded, Load files is the only step: the demo button goes.
  await expect(page.getByRole("main").getByRole("button", { name: "Try the demo" })).toHaveCount(0);
  await page.getByRole("navigation", { name: "Boards" }).getByRole("link", { name: "Team", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "Team" })).toHaveText("Customer Portal");

  await page.getByRole("region", { name: "Demo" }).getByRole("button", { name: "Leave the demo" }).click();
  await expect(bar).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Try the demo" }).first()).toBeVisible();
});

test("files picked on Files & data load without the demo, and the boards read them", async ({ page }) => {
  await page.goto("/#/files");
  await page.locator('input[type="file"]').first().setInputFiles(FILES);
  await openFileSection(page, "Profiles");
  await expect(page.getByRole("heading", { name: /^Profiles/ })).toContainText("(3)");
  await expect(page.getByRole("region", { name: "Demo" })).toHaveCount(0);
  await page.getByRole("navigation", { name: "Boards" }).getByRole("link", { name: "Team", exact: true }).click();
  // Team Heron has 3 people, under the default of 5: no team numbers show (ADR-0044).
  await expect(page.getByRole("main")).toContainText("No team to show yet");
  await expect(page.getByRole("main")).not.toContainText("Customer Portal");
});

test("an old /explore link opens Files & data; Settings opens with Set up a Circle", async ({ page }) => {
  await page.goto("/#/explore");
  await expect(page).toHaveURL(/#\/files$/);
  await expect(page.getByRole("heading", { level: 1, name: "Files & data" })).toBeVisible();

  await page.getByRole("navigation", { name: "Boards" }).getByRole("link", { name: "Settings", exact: true }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Set up a Circle" })).toBeVisible();
  // The old switches for the 42 questions are gone (B5c).
  await expect(page.getByRole("heading", { name: "Sections" })).toHaveCount(0);
  await expect(page.getByText("Leader mindset statements")).toHaveCount(0);
  await page.getByLabel("Circle name").fill("Heron Circle");
  await page.getByLabel("Circle name").blur();
  await page.reload();
  await page.getByRole("link", { name: "Copilot Value Hub" }).click();
  await expect(page.getByRole("main")).toContainText("This browser is set up for the Circle Heron Circle.");
});

test("an invite opens Where am I with AI?; the empty team board still offers the demo", async ({ page }) => {
  await inviteToFiles(page, "circle=Heron&view=team");
  await page.getByRole("navigation", { name: "Boards" }).getByRole("link", { name: "Team", exact: true }).click();
  await page.getByRole("button", { name: "Try the demo" }).first().click();
  await expect(page.getByRole("region", { name: "Demo" })).toBeVisible();
});

test("leaving the demo keeps your own files", async ({ page }) => {
  await demoOnFiles(page);
  await page.locator('input[type="file"]').first().setInputFiles(FILES[0]);
  await openFileSection(page, "Profiles");
  await expect(page.getByRole("heading", { name: /^Profiles/ })).toContainText(/\(21\)/);
  await page.getByRole("region", { name: "Demo" }).getByRole("button", { name: "Leave the demo" }).click();
  await expect(page.getByRole("region", { name: "Demo" })).toHaveCount(0);
  await openFileSection(page, "Profiles");
  await expect(page.getByRole("heading", { name: /^Profiles/ })).toContainText(/\(1\)/);
  await expect(page.getByRole("main")).not.toContainText("Customer Portal");
});

test("the demo brings invented costs, so /value shows the cost and the return and the form holds them", async ({ page }) => {
  await demoOnFiles(page);
  await openCostForm(page);
  await expect(page.getByLabel("Currency label")).toHaveValue("EUR");
  await expect(page.getByRole("group", { name: /Customer Portal/ }).getByLabel("Paid seats", { exact: true })).toHaveValue("6");
  await expect(page.getByTestId("tile-cost")).toContainText("This month costs");
  await expectNoA11yIssues(page);
});

test("a team pack saved during the demo holds only your own data, and leaving keeps the costs you typed", async ({ page }) => {
  await demoOnFiles(page);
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
  await demoOnFiles(page);
  await openFilesAndData(page);
  await page.locator('input[type="file"]').setInputFiles("test-data/numbers-and-privacy/team-pack-costs-only-usd.json");
  await expect(page.getByText(/Loaded costs for Tools Connectivity/).first()).toBeAttached();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await openCostForm(page);
  await expect(page.getByLabel("Currency label")).toHaveValue("USD");
});

test("an AI Fluency file loaded on Files & data goes to your own page, as Load my files does", async ({ page }) => {
  await page.goto("/#/files");
  await page.locator('input[type="file"]').first().setInputFiles("test-data/numbers-and-privacy/fluency-work-laptop.json");
  await expect(page.getByText(/Your AI Fluency file goes to your own page/).first()).toBeVisible();
  await expect(page.getByRole("region", { name: "All files" }).getByRole("cell", { name: "1 on your own page" })).toBeVisible();
});

test("the usage table shows all its columns on a laptop screen without scrolling sideways", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "a phone scrolls the table");
  await page.setViewportSize({ width: 1280, height: 900 });
  await demoOnFiles(page);
  await openFileSection(page, "Usage export");
  const box = page.getByRole("table", { name: "Usage metrics per GitHub user" }).locator("xpath=..");
  const [scroll, client] = await box.evaluate((el) => [el.scrollWidth, el.clientWidth]);
  expect(scroll).toBeLessThanOrEqual(client);
  await expect(page.getByRole("columnheader", { name: "Chat" })).toBeInViewport();
});
