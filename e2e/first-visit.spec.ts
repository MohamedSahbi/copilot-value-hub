import { expect, test } from "@playwright/test";
import { expectNoA11yIssues } from "./a11y";

// Step B0 (ADR-0036, ADR-0037): the first visit asks one question, each answer opens a board, and Reference lists the 28 KPIs.

// Each board has its own page and journey test: /me (e2e/me-board.spec.ts), /team (e2e/team-board.spec.ts),
// /project (e2e/project-lead-journey.spec.ts) and /value (e2e/vp-journey.spec.ts, B3a).
const QUESTIONS = [{ answer: "How is my team doing?" }, { answer: "Is AI paying off?" }];

test("the first visit asks one question with four answers, and no tabs, with no accessibility issues", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Start with your question");
  const answers = page.getByRole("navigation", { name: "Start with your question" }).getByRole("link");
  await expect(answers).toHaveCount(4);
  await expect(answers.filter({ hasText: "Where am I with AI?" })).toHaveCount(1);
  for (const q of QUESTIONS) await expect(answers.filter({ hasText: q.answer })).toHaveCount(1);
  await expect(page.getByRole("tab")).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expectNoA11yIssues(page);
  expect(errors).toEqual([]);
});

test("Try the demo on the first visit opens today's views with the leader guide, and focus is inside the guide (PR #28 review)", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try the demo" }).click();
  const guide = page.getByRole("dialog");
  await expect(guide).toBeVisible();
  await expect.poll(() => guide.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  await expectNoA11yIssues(page);
  await guide.getByRole("button", { name: "Skip for now" }).click();
  await expect(page.getByRole("region", { name: "Demo" })).toBeVisible();
});

test("Try the demo on today's landing page also leaves focus inside the leader guide (PR #28 review)", async ({ page }) => {
  await page.goto("/#/explore");
  await page.getByRole("button", { name: "Try the demo" }).click();
  const guide = page.getByRole("dialog");
  await expect(guide).toBeVisible();
  await expect.poll(() => guide.evaluate((el) => el.contains(document.activeElement))).toBe(true);
});

test("what is loaded stays when you go back to the question and open another board", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  await page.goto("/");
  await page.getByRole("button", { name: "Try the demo" }).click();
  await expect(page.getByRole("region", { name: "Demo" })).toBeVisible();
  await page.getByRole("link", { name: "Copilot Value Hub" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await page.getByRole("link", { name: /How is my team doing\?/ }).click();
  // The demo is loaded, so the team board shows it and no longer offers the demo.
  await expect(page.getByRole("button", { name: "Try the demo" })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Demo" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Phases: how much work people hand to AI" })).toBeVisible();
  await page.getByRole("combobox", { name: "Team" }).click();
  await expect(page.getByRole("option", { name: "Customer Portal" })).toBeVisible();
});

test("a board doesn't offer the demo over your own files", async ({ page }) => {
  await page.goto("/#/explore");
  await page.locator('input[type="file"]').first().setInputFiles("test-data/first-visit/profile-runbooks-shared-with-ops.json");
  await page.getByRole("alertdialog").getByRole("button", { name: "Not now" }).click();
  await expect(page.getByRole("heading", { name: /^Profiles/ })).toContainText("(1)");
  await page.getByRole("link", { name: "Copilot Value Hub" }).click();
  await page.getByRole("link", { name: /Is AI paying off\?/ }).click();
  await expect(page.getByRole("heading", { name: "Since the start" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Try the demo" })).toHaveCount(0);
});

test("an invite link still opens the self-assessment, not the question", async ({ page }) => {
  await page.goto("/#/?circle=Platform&view=team");
  await expect(page.getByRole("tab", { name: "Self-assessment" })).toHaveAttribute("aria-selected", "true");
  await expect(page).toHaveURL(/#\/explore$/);
});

test("Reference lists the 28 KPIs with formula, window, pair and evidence, in plain words, with no accessibility issues", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "How each number is calculated" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Reference");
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  const cards = page.locator("article");
  await expect(cards).toHaveCount(28);
  const out01 = page.getByRole("article", { name: /OUT-01 Merged PRs per active developer/ });
  await expect(out01).toContainText("Σ prs_merged ÷ active people ÷ weeks");
  await expect(out01).toContainText("Measured");
  for (const h of ["How to read every KPI", "Investment (shown only with the cost view on)", "Experience", "Break-even and ROI range", "References"]) {
    await expect(page.getByRole("heading", { level: 2, name: h })).toBeVisible();
  }
  await expect(page.getByRole("main")).not.toContainText(/ADR-\d{4}/);
  await expect(page.getByRole("link", { name: /Writing Code vs\. Shipping Code/ })).toHaveAttribute("target", "_blank");
  // A pair jumps to its KPI.
  await out01.getByRole("link", { name: "OUT-04" }).click();
  await expect(page.getByRole("article", { name: /OUT-04/ })).toBeFocused();
  await expect(page).toHaveURL(/#\/reference$/);
  await expectNoA11yIssues(page);
});

test("a board's KPI link opens Reference at that KPI, and a KPI anchor opened in a new tab lands there too", async ({ page }) => {
  await page.goto("/#/value");
  await page.getByRole("button", { name: "Try the demo" }).click();
  // Cards name the KPI in words, not by its code (Q2, F11).
  await page.getByRole("link", { name: "Value stories", exact: true }).click();
  await expect(page.getByRole("article", { name: /OC-06 Value stories/ })).toBeFocused();
  const fresh = await page.context().newPage();
  await fresh.goto("/#kpi-dep-01");
  await expect(fresh.getByText("Page not found")).toHaveCount(0);
  await expect(fresh.getByRole("article", { name: /DEP-01/ })).toBeFocused();
});

test("the Circle question fills Your team, names other Circles, and Not now holds for the tab (PR #44 review)", async ({ page }) => {
  const disputes = ["1", "2"].map((n) => `test-data/small-teams/profile-disputes-${n}-shared-at-5.json`);
  const ops = "test-data/first-visit/profile-runbooks-shared-with-ops.json";
  await page.goto("/#/explore");
  await page.locator('input[type="file"]').first().setInputFiles([...disputes, ops]);
  const dialog = page.getByRole("alertdialog", { name: 'Use the Circle "Payments"?' });
  await expect(dialog).toContainText('Your team: "Disputes". 1 file was shared with "Ops".');
  await dialog.getByRole("button", { name: "Not now" }).click();
  await page.locator('input[type="file"]').first().setInputFiles(ops);
  await expect(page.getByRole("heading", { name: /^Profiles/ })).toContainText("(3)");
  await expect(page.getByRole("alertdialog")).toHaveCount(0);

  await page.goto("about:blank");
  await page.goto("/#/explore");
  await page.locator('input[type="file"]').first().setInputFiles(disputes);
  const again = page.getByRole("alertdialog", { name: 'Use the Circle "Payments"?' });
  await expect(again).toContainText('Your team: "Disputes".');
  await again.getByRole("button", { name: "Use Payments" }).click();
  await page.getByRole("tab", { name: "Settings" }).click();
  const circle = page.getByRole("region", { name: "Your Circle" });
  await expect(circle.getByLabel("Circle name")).toHaveValue("Payments");
  await expect(circle.getByLabel("Your team")).toHaveValue("Disputes");
});

// Q2 (F6, F8): every board ends with the same row, and /project says what a longer review wait means.
test("every board ends with the other boards, then Reference, Files & data and Settings", async ({ page }) => {
  const boards = [
    { path: "/#/me", question: "Where am I with AI?" },
    { path: "/#/team", question: "How is my team doing?" },
    { path: "/#/value", question: "Is AI paying off?" },
    { path: "/#/project", question: "How is AI helping my project?" },
  ];
  for (const { path, question } of boards) {
    await page.goto(path);
    const more = page.getByRole("navigation", { name: "More", exact: true });
    const others = boards.filter((b) => b.question !== question).map((b) => b.question);
    await expect(more.getByRole("link")).toHaveText([...others, "Reference", "Files & data", "Settings"]);
  }
  await page.goto("/#/project");
  await page.getByRole("button", { name: "Try the demo" }).first().click();
  await expect(page.getByTestId("tile-first-review")).toContainText("The typical wait is longer than 3.7 hours at the start.");
});
