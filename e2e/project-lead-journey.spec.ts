import { expect, test } from "@playwright/test";
import { costsOn, openFileSection } from "./demo";
import { expectNoA11yIssues } from "./a11y";

// Cost on, as before B3a made it off by default (ADR-0040): the credits tile needs it.
test.beforeEach(({ page }) => costsOn(page));

// Step B4: the project lead's board, `/project` (ADR-0039, ADR-0044, ADR-0054). Test data: test-data/project-board/.
// The whole path (AGENTS.md, Consistency): arrive, set up a project, load its files on the board, leave, come back.

const ROSTER = ["pine-dev-sample", "moss-dev-sample", "fern-dev-sample", "reed-dev-sample", "sage-lead-sample"];

test("a project lead sets up a project, loads its files on the board, leaves and comes back with nothing lost", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  await page.goto("/");
  await page.getByRole("link", { name: /How is AI helping my project\?/ }).click();
  const h1 = page.getByRole("heading", { level: 1 });
  await expect(h1).toHaveText("How is AI helping my project?");
  await expect(h1).toBeFocused();

  // Nothing loaded: your own step first, then the demo (decision 142).
  await expect(page.getByRole("heading", { name: "No project yet" })).toBeVisible();
  const own = await page.getByRole("button", { name: "Set up a project" }).boundingBox();
  const demo = await page.getByRole("button", { name: "Try the demo" }).boundingBox();
  expect(own!.x).toBeLessThan(demo!.x);
  await expectNoA11yIssues(page);
  await page.screenshot({ path: test.info().outputPath("project-1-empty.png"), fullPage: true });

  // Set up with four people: under 5, the board says how many it needs and shows no number.
  await page.getByRole("button", { name: "Set up a project" }).click();
  await page.getByLabel("Project name").fill("Osprey launch");
  await page.getByLabel("Repositories").fill("sample-org/osprey-app\nhttps://github.com/sample-org/osprey-api");
  await page.getByLabel("People on the project").fill(ROSTER.slice(0, 4).join("\n"));
  await expect(page.getByText("4 people so far; numbers show from 5.")).toBeVisible();
  // Save turns on as the form fills: let its fade finish before the contrast check.
  await expect(page.getByRole("button", { name: "Save project" })).toHaveCSS("opacity", "1");
  await expectNoA11yIssues(page);
  await page.getByRole("button", { name: "Save project" }).click();
  await expect(page.getByRole("heading", { name: "This project needs 5 people" })).toBeVisible();
  await expect(page.getByTestId("tile-throughput")).toHaveCount(0);

  // Add the fifth person, then load both files on this board.
  await page.getByTestId("project-too-few").getByRole("button", { name: "Edit project" }).click();
  await page.getByLabel("People on the project").fill(ROSTER.join("\n"));
  await page.getByRole("button", { name: "Save project" }).click();
  await expect(page.getByRole("heading", { name: "Load this project's files" })).toBeVisible();
  const files = page.getByRole("region", { name: "Files for this project" });
  await files.locator('input[type="file"]').setInputFiles([
    "test-data/project-board/repos-sample-org-aug-nov.ndjson",
    "test-data/team-board/usage-osprey-september.ndjson",
    "test-data/team-board/usage-osprey-october-november.ndjson",
  ]);
  await expect(page.getByTestId("throughput")).toHaveText("7 merged pull requests per person a week");
  await expect(page.getByTestId("tile-throughput")).toContainText("Up from 5 a week at the start.");
  await expect(page.getByTestId("agent-share")).toHaveText("37% of merged pull requests");
  await expect(page.getByTestId("first-review")).toHaveText("3.5 hours typical wait");
  await expect(page.getByTestId("project-median")).toHaveText("Median phase: Pair");
  await expect(page.getByTestId("credits")).toHaveText("100 AI credits");
  await expect(page.getByTestId("repos-loaded")).toContainText("Repository report: 2 of 2 repositories. Delivery file: none of the project's repositories yet. Usage export: 5 of 5 people on the roster found.");
  await expectNoA11yIssues(page);
  await page.screenshot({ path: test.info().outputPath("project-2-board.png"), fullPage: true });

  // Leave for Files and data: the files loaded here are listed there too. Then come back from the menu.
  await page.getByRole("navigation", { name: "More" }).getByRole("link", { name: "Files & data" }).click();
  await expect(page.getByText("repos-sample-org-aug-nov.ndjson").first()).toBeVisible();
  await page.getByRole("navigation", { name: "Boards" }).getByRole("link", { name: "Project", exact: true }).click();
  await expect(page.getByTestId("throughput")).toHaveText("7 merged pull requests per person a week");
  expect(errors).toEqual([]);
});

test("the demo pictures two projects, with a person on both, and leaves nothing behind", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  await page.goto("/#/project");
  await page.getByRole("button", { name: "Try the demo" }).click();
  await expect(page.getByRole("region", { name: "Demo" })).toBeVisible();
  await expect(page.getByTestId("tile-throughput")).toBeVisible();
  // One person is on both projects: only "about" shows, so their credits can't be worked out (PR #60 review).
  await expect(page.getByTestId("credits")).toHaveText(/^About [\d,.]+ AI credits$/);
  await expectNoA11yIssues(page);
  await page.getByRole("combobox", { name: "Project" }).click();
  await page.getByRole("option", { name: "Fleet map" }).click();
  await expect(page.getByTestId("tile-throughput")).toBeVisible();
  await page.getByRole("button", { name: "Leave the demo" }).click();
  await expect(page.getByRole("heading", { name: "No project yet" })).toBeVisible();
});

test("with Costs per team off, credits don't show and the board says where to turn them on", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  await page.goto("/#/project");
  await page.getByRole("button", { name: "Try the demo" }).click();
  await page.getByRole("navigation", { name: "More" }).getByRole("link", { name: "Settings" }).click();
  await page.getByRole("switch", { name: /Costs per team/ }).click();
  await page.getByRole("navigation", { name: "Boards" }).getByRole("link", { name: "Project", exact: true }).click();
  await expect(page.getByTestId("tile-credits")).toHaveCount(0);
  await expect(page.getByTestId("tile-throughput")).toContainText("Credits of people working here show when Costs per team is on in Settings.");
});

test("a project in Azure Repos gets time to first review and PR size from the delivery file, loaded on the board", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  await page.goto("/#/project");
  await page.getByRole("button", { name: "Set up a project" }).click();
  await page.getByLabel("Project name").fill("Osprey on Azure");
  await page.getByLabel("Repositories").fill("example-org/Birds/osprey-api\nhttps://dev.azure.com/example-org/Birds/_git/osprey-web");
  await page.getByLabel("People on the project").fill(ROSTER.join("\n"));
  await page.getByRole("button", { name: "Save project" }).click();
  await expect(page.getByRole("heading", { name: "Load this project's files" })).toBeVisible();

  // The delivery file is offered and loaded on this board, like the other files (consistency rule).
  const files = page.getByRole("region", { name: "Files for this project" });
  await expect(files).toContainText("The delivery file (CSV, one row per repository and week)");
  await files.locator('input[type="file"]').setInputFiles(["test-data/delivery-data/delivery-osprey-by-repo.csv"]);
  const tile = page.getByTestId("tile-delivery");
  await expect(tile.getByRole("heading", { name: "Time to first review, with PR size" })).toBeVisible();
  await expect(tile).toContainText("30 merged PRs");
  await expect(tile.getByTestId("first-review")).toContainText("9 hours median");
  await expect(tile.getByTestId("pr-size")).toContainText("125 lines changed, median");
  await expect(page.getByTestId("repos-loaded")).toContainText("Delivery file: 2 of 2 repositories.");
  // No usage export or GitHub report yet: no hero number is made up.
  await expect(page.getByTestId("tile-throughput")).toHaveCount(0);
  await expectNoA11yIssues(page);
  await page.screenshot({ path: test.info().outputPath("project-6-azure-delivery.png"), fullPage: true });

  // A team-level delivery file can't be split by repository: the board says so.
  await files.locator('input[type="file"]').setInputFiles(["test-data/delivery-data/delivery-osprey.csv"]);
  await expect(page.getByText(/one row per team, not per repository/)).toBeVisible();

  // Files and data lists it, and the way back keeps the board.
  await page.getByRole("link", { name: "Files & data" }).first().click();
  await openFileSection(page, "Delivery data");
  await expect(page.getByTestId("delivery-loaded")).toContainText("Loaded:");
  await page.goto("/#/project");
  await expect(page.getByTestId("tile-delivery")).toBeVisible();
});

test("with files loaded elsewhere but no project yet, /project still starts with No project yet and the demo (Q2, F16, F21)", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  await page.goto("/#/files");
  await page.locator('input[type="file"]').first().setInputFiles("test-data/charts/team-pack-two-assessments.json");
  await expect(page.locator("[data-sonner-toast]").getByText(/^Loaded /)).toBeVisible();
  await page.getByRole("navigation", { name: "Boards" }).getByRole("link", { name: "Project", exact: true }).click();
  // The "Loaded …" message belongs to the page it came from: it closes when another opens (Q2, F21).
  await expect(page.locator("[data-sonner-toast]").getByText(/^Loaded /)).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "No project yet" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Try the demo" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Files for this project" })).toHaveCount(0);
  await page.getByRole("button", { name: "Set up a project" }).click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("heading", { name: "No project yet" })).toBeVisible();
});
