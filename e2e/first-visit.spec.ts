import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Step B0 (ADR-0036, ADR-0037): the first visit asks one question, each answer opens a board, and Reference lists the 28 KPIs.

async function noSeriousIssues(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const serious = violations.filter((v) => v.impact === "moderate" || v.impact === "serious" || v.impact === "critical");
  expect(serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
}

// With nothing loaded, each board offers its own first step and "Try the demo" (Mohamed, 8 Dec). Boards whose tab
// would be empty offer "Load your own files" instead of opening it.
const QUESTIONS = [
  { answer: "Where am I with AI?", path: "#/me", meanwhile: "Start the self-assessment", tab: "Self-assessment", demoTab: "Profile & tips" },
  { answer: "How is my team doing?", path: "#/team", meanwhile: "Load your own files", tab: "Files & data", demoTab: "Team board" },
  { answer: "Is AI paying off?", path: "#/value", meanwhile: "Load your own files", tab: "Files & data", demoTab: "Investment" },
  { answer: "How is AI helping my project?", path: "#/project", meanwhile: "Load your own files", tab: "Files & data", demoTab: "Team board" },
];

test("the first visit asks one question with four answers, and no tabs, with no accessibility issues", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Start with your question");
  const answers = page.getByRole("navigation", { name: "Start with your question" }).getByRole("link");
  await expect(answers).toHaveCount(4);
  for (const q of QUESTIONS) await expect(answers.filter({ hasText: q.answer })).toHaveCount(1);
  await expect(page.getByRole("tab")).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await noSeriousIssues(page);
  expect(errors).toEqual([]);
});

// `/team` is built (step B2): e2e/team-board.spec.ts checks it.
for (const q of QUESTIONS.filter((x) => x.path !== "#/team")) {
  test(`"${q.answer}" opens its board with focus on its heading, and the board leads to today's views`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
    await page.goto("/");
    await page.getByRole("link", { name: new RegExp(q.answer.replace("?", "\\?")) }).click();
    await expect(page).toHaveURL(new RegExp(`${q.path}$`));
    const h1 = page.getByRole("heading", { level: 1 });
    await expect(h1).toHaveText(q.answer);
    await expect(h1).toBeFocused();
    await expect(page.getByRole("heading", { name: "This board is being built" })).toBeVisible();
    const more = page.getByRole("navigation", { name: "More" });
    for (const name of ["Reference", "Files and data", "Settings"]) await expect(more.getByRole("link", { name })).toBeVisible();
    await noSeriousIssues(page);
    // Same order on every board: your own step first, then the demo (decision 142).
    const ownBox = await page.getByRole("link", { name: q.meanwhile }).boundingBox();
    const demoBox = await page.getByRole("button", { name: "Try the demo" }).boundingBox();
    expect(ownBox!.x).toBeLessThan(demoBox!.x);
    await page.getByRole("link", { name: q.meanwhile }).click();
    await expect(page.getByRole("tab", { name: q.tab, exact: true })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("region", { name: "Demo" })).toHaveCount(0);
  });

  test(`"${q.answer}" offers the demo, which opens ${q.demoTab} with invented data`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
    await page.goto(`/${q.path}`);
    await page.getByRole("button", { name: "Try the demo" }).click();
    await expect(page.getByRole("tab", { name: q.demoTab, exact: true })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("region", { name: "Demo" })).toBeVisible();
    if (q.demoTab === "Profile & tips") await expect(page.getByRole("tabpanel")).toContainText("Lucie Veselá");
  });
}

test("Try the demo on the first visit opens today's views with the leader guide, and focus is inside the guide (PR #28 review)", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try the demo" }).click();
  const guide = page.getByRole("dialog");
  await expect(guide).toBeVisible();
  await expect.poll(() => guide.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  await noSeriousIssues(page);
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
  await expect(page.getByRole("heading", { name: "Movement between phases" })).toBeVisible();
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
  await expect(page.getByRole("link", { name: "Open Investment" })).toBeVisible();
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
  await noSeriousIssues(page);
});

test("a board's KPI link opens Reference at that KPI, and a KPI anchor opened in a new tab lands there too", async ({ page }) => {
  await page.goto("/#/value");
  await page.getByRole("link", { name: "OC-06" }).click();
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
