import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { openDemo, saveKeptPack, inviteToExplore } from "./demo";
import { expectNoA11yIssues } from "./a11y";
import { fileRow, loadInRow } from "./your-files";

// Step B1, first PR: "Where am I with AI?" (`/me`): six quick questions, the result, Sharpen, the change, the profile file.

/** "Open your profile file" in "Your files" on /me. */
async function openOwnFile(page: Page, path: string) {
  await loadInRow(page, "Your profile file", path);
}

async function answerAll(page: Page, pick: number) {
  const groups = page.getByRole("radiogroup");
  const n = await groups.count();
  for (let i = 0; i < n; i++) await groups.nth(i).getByRole("radio").nth(pick).check();
}

test("the six quick questions give a first result with tips, with no accessibility issues", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.getByRole("link", { name: /Where am I with AI\?/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  // Your own step first, then the demo (decision 142).
  const own = await page.getByRole("button", { name: "Answer six questions" }).boundingBox();
  const demo = await page.getByRole("button", { name: "Try the demo" }).boundingBox();
  expect(own!.x).toBeLessThan(demo!.x);
  await expectNoA11yIssues(page);

  await page.getByRole("button", { name: "Answer six questions" }).click();
  await expect(page.getByRole("radiogroup")).toHaveCount(6);
  await expectNoA11yIssues(page);
  // A missing answer is named, and nothing is scored.
  await page.getByRole("button", { name: "See my result" }).click();
  await expect(page.getByText("Pick one answer.").first()).toBeVisible();
  await answerAll(page, 4);
  await page.getByRole("button", { name: "See my result" }).click();

  const result = page.getByRole("region", { name: "Your result", exact: true });
  await expect(page.getByRole("heading", { name: "Your result", exact: true })).toBeFocused();
  await expect(result).toContainText("Lead and orchestrate");
  const fluencyTile = result.getByRole("group", { name: "Agentic fluency" });
  const basicsTile = result.getByRole("group", { name: "Engineering fundamentals" });
  await expect(fluencyTile).toContainText("100 of 100");
  await expect(fluencyTile).toContainText("Strategist stage · high (50 or more)");
  await expect(basicsTile).toContainText("100 of 100");
  await expect(basicsTile).toContainText("strong (60 or more)");
  await expect(result).toContainText("First result: 6 of 14 questions");
  await expect(result.locator('[aria-current="true"]')).toContainText("You are here");
  await expect(page.getByRole("region", { name: "What to try next" }).getByRole("listitem")).toHaveCount(2);
  // No empty "Change since last time" card: the result says how to see a change (decision 181).
  await expect(result).toContainText("This is your first result");
  await expect(page.getByRole("region", { name: "Change since last time" })).toHaveCount(0);
  await expectNoA11yIssues(page);

  // Sharpen: the other eight, added to the same result.
  await page.getByRole("button", { name: "Answer the other 8 questions" }).click();
  await expect(page.getByRole("radiogroup")).toHaveCount(8);
  await answerAll(page, 0);
  await page.getByRole("button", { name: "Update my result" }).click();
  await expect(result).toContainText("Grow step by step");
  await expect(fluencyTile).toContainText("38 of 100");
  await expect(basicsTile).toContainText("50 of 100");
  await expect(result).not.toContainText("First result");
  await expect(page.getByRole("button", { name: "Answer the other 8 questions" })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("opening your profile file shows the change since the result before", async ({ page }) => {
  await page.goto("/#/me");
  await openOwnFile(page, "test-data/me-quick-pass/profile-dev-kite-two-results.json");
  // No handle saved on this device, so it asks first.
  await page.getByRole("alertdialog", { name: "Is this you?" }).getByRole("button", { name: "Yes, it's mine" }).click();
  await expect(page.getByRole("region", { name: "Your result", exact: true })).toContainText("Go agentic");
  const change = page.getByRole("region", { name: "Change since last time" });
  await expect(change).toContainText("Since 2 Oct 2026 (59 days earlier)");
  await expect(change).toContainText("Agentic fluency: 8 to 38, up 30");
  await expect(change).toContainText("Engineering fundamentals: 67 to 71, up 4");
  await expect(change).toContainText("Result: Go agentic (the same)");
  await expectNoA11yIssues(page);
});

test("your result goes in your own profile file, never in a team pack", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  await page.goto("/#/me");
  await page.getByRole("button", { name: "Answer six questions" }).click();
  await answerAll(page, 2);
  await page.getByRole("button", { name: "See my result" }).click();
  await page.getByRole("button", { name: "Make my profile file" }).click();
  await expect(page.getByText("Type your team's name.")).toBeVisible();
  await page.getByLabel("Your team").fill("Kite");
  await page.getByRole("button", { name: "Make my profile file" }).click();
  await page.getByRole("button", { name: "Download profile file" }).click();
  await expect(page.getByRole("dialog")).toContainText("1 result with your answers, kept in this file for your next visit");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("dialog").getByRole("button", { name: "Download" }).click()]);
  const file = JSON.parse(readFileSync((await download.path())!, "utf8")) as { profile: { team: string; checks: { answers: Record<string, number> }[] } };
  expect(file.profile.team).toBe("Kite");
  expect(file.profile.checks).toHaveLength(1);
  expect(Object.keys(file.profile.checks[0].answers).sort()).toEqual(["af1", "af2", "af6", "eb1", "eb4", "eb5"]);

  // The profile made on /me is loaded in this tab: a team pack saved now leaves its results out.
  await page.getByRole("link", { name: "Files & data" }).click();
  await expect(page.getByRole("heading", { name: /^Profiles/ })).toContainText("(1)");
  const [pack] = await Promise.all([page.waitForEvent("download"), saveKeptPack(page)]);
  const teamPack = JSON.parse(readFileSync((await pack.path())!, "utf8")) as { profiles: Record<string, unknown>[] };
  expect(teamPack.profiles).toHaveLength(1);
  expect(teamPack.profiles[0]).not.toHaveProperty("checks");
});

test("the demo shows an invented developer's result and change, and can be left", async ({ page }) => {
  await page.goto("/#/me");
  await page.getByRole("button", { name: "Try the demo" }).click();
  await expect(page.getByRole("region", { name: "Demo" })).toBeVisible();
  const result = page.getByRole("region", { name: "Your result", exact: true });
  await expect(result).toContainText("The demo's invented developer, 28 Nov 2026");
  await expect(result).toContainText("Strengthen foundations");
  await expect(page.getByRole("region", { name: "Change since last time" })).toContainText("Result: Grow step by step to Strengthen foundations");
  await expect(page.getByRole("button", { name: "Answer again" })).toHaveCount(0);
  await expectNoA11yIssues(page);
  await page.getByRole("button", { name: "Leave the demo" }).click();
  await expect(page.getByRole("heading", { name: "Six quick questions" })).toBeVisible();
});

test("within a month of your latest result you can't start a new one, and your own download can leave results out (PR #52 review)", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-09T12:00:00"));
  await page.goto("/#/me");
  await openOwnFile(page, "test-data/me-quick-pass/profile-dev-kite-two-results.json");
  await page.getByRole("alertdialog", { name: "Is this you?" }).getByRole("button", { name: "Yes, it's mine" }).click();
  await expect(page.getByRole("region", { name: "Your result", exact: true })).toContainText("Go agentic");
  await expect(page.getByRole("button", { name: "Answer again" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Answer the other 8 questions" })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Change since last time" })).toContainText("you can answer again from 28 Dec 2026");

  await page.getByRole("button", { name: "Download profile file" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("2 results with your answers, kept in this file for your next visit");
  await dialog.getByRole("checkbox", { name: /Keep my results/ }).uncheck();
  await expect(dialog).toContainText("left out of this copy");
  const [download] = await Promise.all([page.waitForEvent("download"), dialog.getByRole("button", { name: "Download" }).click()]);
  const file = JSON.parse(readFileSync((await download.path())!, "utf8")) as { profile: Record<string, unknown> };
  expect(file.profile).not.toHaveProperty("checks");
});

test("a lead downloading a member's profile file never gets the member's results (PR #52 review)", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  // A Circle where the lead sees each person, so Profile & tips opens someone else's profile.
  await inviteToExplore(page, "circle=Kite&view=person");
  await page.getByRole("tab", { name: "Files & data" }).click();
  await page.locator('input[type="file"]').first().setInputFiles("test-data/me-quick-pass/profile-dev-kite-two-results.json");
  const ask = page.getByRole("alertdialog");
  if (await ask.isVisible().catch(() => false)) await ask.getByRole("button", { name: "Not now" }).click();
  await expect(page.getByRole("heading", { name: /^Profiles/ })).toContainText("(1)");
  await page.getByRole("tab", { name: "Profile & tips" }).click();
  await page.getByRole("button", { name: "Download profile file" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).not.toContainText("Where am I with AI?");
  const [download] = await Promise.all([page.waitForEvent("download"), dialog.getByRole("button", { name: "Download" }).click()]);
  const file = JSON.parse(readFileSync((await download.path())!, "utf8")) as { profile: Record<string, unknown> };
  expect(file.profile.team).toBe("Kite");
  expect(file.profile).not.toHaveProperty("checks");
});

test("your own results never go into the demo's sample profile file (PR #52 review round 2)", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  await page.goto("/#/me");
  await page.getByRole("button", { name: "Answer six questions" }).click();
  await answerAll(page, 3);
  await page.getByRole("button", { name: "See my result" }).click();
  await page.getByRole("link", { name: "Files & data" }).click();
  await openDemo(page);
  await page.getByRole("region", { name: "Demo" }).getByRole("button", { name: "Open the sample profile" }).click();
  await page.getByRole("button", { name: "Download profile file" }).click();
  await expect(page.getByRole("dialog")).toContainText("2 results with your answers");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("dialog").getByRole("button", { name: "Download" }).click()]);
  const file = JSON.parse(readFileSync((await download.path())!, "utf8")) as { profile: { checks: { date: string }[] } };
  expect(file.profile.checks.map((c) => c.date)).toEqual(["2026-10-31", "2026-11-28"]);
});

test("B1b: your phase beside GitHub's label, the change, your credits, and a private goal", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  await page.goto("/#/me");
  await openOwnFile(page, "test-data/me-quick-pass/profile-dev-kite-two-results.json");
  await page.getByRole("alertdialog", { name: "Is this you?" }).getByRole("button", { name: "Yes, it's mine" }).click();
  const phase = page.getByRole("region", { name: "Your phase: how much work you hand to AI" });
  // No usage yet: the card is not drawn; "Your files" names the file (DESIGN.md, U1).
  await expect(phase).toHaveCount(0);
  await expect(fileRow(page, "GitHub Copilot usage export")).toContainText("Not loaded");
  // Loaded right here, no trip to Files and data (Mohamed, 9 Dec).
  await expect(fileRow(page, "GitHub Copilot usage export").getByRole("button", { name: "Add one usage export" })).toBeVisible();
  await loadInRow(page, "GitHub Copilot usage export", "test-data/me-phase/usage-kite-october-november.ndjson");
  await expect(page.getByText("Loaded usage from usage-kite-october-november.ndjson.")).toBeVisible();

  // Your phase first, on the 0 to 4 scale; then by tool; then GitHub's own label, on its own (Mohamed, 10 Dec).
  await expect(phase).toContainText("3 Delegate (on a scale of 0 to 4)");
  await expect(phase.getByRole("list", { name: "Phases, 0 to 4" }).locator('[aria-current="step"]')).toHaveText("3 Delegate");
  await expect(phase).toContainText("Next: 4 Orchestrate.");
  await expect(phase).toContainText("28 days to 30 Nov 2026 · up from 1 Assist the 28 days before · your highest phase in any tool");
  const tools = phase.getByRole("list", { name: "Your phase by tool" });
  await expect(tools.getByRole("listitem").first()).toContainText("GitHub Copilot");
  await expect(tools.getByRole("listitem").first()).toContainText("3 Delegate · active on 10 days");
  await expect(tools.getByRole("listitem").first().locator('[title="4 Orchestrate"]')).toHaveCount(1);
  await expect(tools).toContainText("Claude Code");
  await expect(tools).toContainText("Not counted yet");
  await expect(phase).toContainText("Code-first (GitHub's own label for your latest day, 30 Nov 2026; GitHub phases, May 2026)");
  await expect(phase).not.toContainText(/differ/);
  await expect(phase).toContainText("45 in these 28 days");
  await expectNoA11yIssues(page);

  const goal = page.getByRole("region", { name: "Your phase goal" });
  await expect(goal.getByRole("radio")).toHaveCount(1);
  await goal.getByLabel(/4 Orchestrate/).check();
  await goal.getByRole("button", { name: "Set goal" }).click();
  const now = new Date();
  const day = (d: Date) => new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const fmt = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const set = day(now);
  const until = new Date(set.getTime() + 28 * 86_400_000);
  await expect(goal).toContainText(`Goal: 4 Orchestrate by ${fmt(until)} (set on ${fmt(set)})`);
  await expect(goal).toContainText("Your latest phase is 3 Delegate.");
  await page.getByRole("button", { name: "Download profile file" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("4 Orchestrate, set on");
  const [download] = await Promise.all([page.waitForEvent("download"), dialog.getByRole("button", { name: "Download" }).click()]);
  const filePath = (await download.path())!;
  const file = JSON.parse(readFileSync(filePath, "utf8")) as { profile: { phaseGoal?: unknown } };
  expect(file.profile.phaseGoal).toEqual({ phase: 4, set: set.toISOString().slice(0, 10) });
  // Unticked, the copy you send has neither your results nor your goal (D-10).
  await page.getByRole("button", { name: "Download profile file" }).click();
  await dialog.getByRole("checkbox", { name: /Keep my results and phase goal/ }).uncheck();
  await expect(dialog).toContainText("left out of this copy");
  const [copy] = await Promise.all([page.waitForEvent("download"), dialog.getByRole("button", { name: "Download" }).click()]);
  const sent = JSON.parse(readFileSync((await copy.path())!, "utf8")) as { profile: Record<string, unknown> };
  expect(sent.profile).not.toHaveProperty("phaseGoal");
  expect(sent.profile).not.toHaveProperty("checks");
  await goal.getByRole("button", { name: "Clear goal" }).click();
  await expect(goal.getByRole("button", { name: "Set goal" })).toBeVisible();

  // A team pack made from the file that has the goal leaves it out (PR #54 review).
  await page.getByRole("link", { name: "Files & data" }).click();
  await expect(page.getByRole("tab", { name: "Files & data" })).toHaveAttribute("aria-selected", "true");
  await page.locator('input[type="file"]').first().setInputFiles(filePath);
  const [pack] = await Promise.all([page.waitForEvent("download"), saveKeptPack(page)]);
  const teamPack = JSON.parse(readFileSync((await pack.path())!, "utf8")) as { profiles: Record<string, unknown>[] };
  expect(teamPack.profiles.length).toBeGreaterThan(0);
  for (const p of teamPack.profiles) { expect(p).not.toHaveProperty("phaseGoal"); expect(p).not.toHaveProperty("checks"); }
});

test("with a team's usage file, /me uses only your own profile's IDs, never a typed handle (PR #54 review)", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  await page.goto("/#/explore");
  await page.locator('input[type="file"]').first().setInputFiles("test-data/me-phase/usage-kite-october-november.ndjson");
  await expect(page.getByTestId("file-history")).toContainText("usage for 2 users");
  await page.getByRole("link", { name: "Copilot Value Hub" }).click();
  await page.getByRole("link", { name: /Where am I with AI\?/ }).click();
  await page.getByRole("button", { name: "Answer six questions" }).click();
  await answerAll(page, 2);
  await page.getByRole("button", { name: "See my result" }).click();
  const phase = page.getByRole("region", { name: "Your phase: how much work you hand to AI" });
  await expect(phase).toContainText("The usage loaded here has several people");
  await expect(phase.getByLabel(/GitHub handle/)).toHaveCount(0);
  await expect(phase).not.toContainText("Delegate");
  // Making a profile here asks no handle either, so it can't be used to look someone up.
  const keep = page.getByRole("region", { name: "Keep your result" });
  await expect(keep.getByLabel(/GitHub handle/)).toHaveCount(0);
  await keep.getByLabel("Your team").fill("Kite");
  await keep.getByRole("button", { name: "Make my profile file" }).click();
  await expect(phase).toContainText("The usage loaded here has several people");
  await expect(phase).not.toContainText("Delegate");
  // Loaded in Files and data, it is removed there: /me says so instead of a dead end.
  await expect(fileRow(page, "GitHub Copilot usage export")).toContainText("Loaded in Files & data: remove it there.");
});

test("a usage export loaded in Your files can be removed on its own, and another added, like the AI Fluency file (Mohamed, 9-10 Dec)", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  await page.goto("/#/me");
  const phase = page.getByRole("region", { name: "Your phase: how much work you hand to AI" });
  const usage = fileRow(page, "GitHub Copilot usage export");
  await loadInRow(page, "GitHub Copilot usage export", "test-data/me-phase/usage-kite-october-november.ndjson");
  await expect(phase).toContainText("The usage loaded here has several people");
  await expect(usage.getByRole("button", { name: "Add another usage export" })).toBeVisible();
  await loadInRow(page, "GitHub Copilot usage export", "test-data/agent-edits/usage-agent-mode-and-edits.ndjson");
  const loaded = usage.getByRole("list", { name: "Usage exports loaded here" }).getByRole("listitem");
  await expect(loaded).toHaveCount(2);
  // Each file has its own Remove: taking one off keeps the other.
  await usage.getByRole("button", { name: "Remove usage-agent-mode-and-edits.ndjson" }).click();
  await expect(loaded).toHaveCount(1);
  await expect(usage).toContainText("usage-kite-october-november.ndjson");
  await usage.getByRole("button", { name: "Remove usage-kite-october-november.ndjson" }).click();
  await expect(phase).toHaveCount(0);
  await expect(usage).toContainText("Not loaded");
  await expect(usage.getByRole("button", { name: "Add one usage export" })).toBeVisible();
  // Check contrast once the older toasts have faded out (only three show), not halfway through.
  const hidden = page.locator('[data-sonner-toast][data-visible="false"]');
  await expect(hidden).toHaveCount(1);
  await expect(hidden).toHaveCSS("opacity", "0");
  await expectNoA11yIssues(page);
});

test("the tips come right after the result, and your AI Fluency file loads on /me and goes in your profile file", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  await page.goto("/#/me");
  // Your files can load before the questions too; the row says how to make the AI Fluency file.
  const row = fileRow(page, "AI Fluency file");
  await row.getByRole("button", { name: "How to make it" }).click();
  await expect(row).toContainText("Get your file: run this in a terminal");
  await page.getByRole("button", { name: "Answer six questions" }).click();
  await answerAll(page, 2);
  await page.getByRole("button", { name: "See my result" }).click();
  const order = await page.locator("main h2").allTextContents();
  expect(order.indexOf("What to try next")).toBe(order.indexOf("Your result") + 1);

  // With nothing to show, the card is not drawn; once loaded, it joins the answers, before "Your files" (DESIGN.md).
  const fluency = page.getByRole("region", { name: "Your AI Fluency file" });
  await expect(fluency).toHaveCount(0);
  await loadInRow(page, "AI Fluency file", "test-data/numbers-and-privacy/fluency-work-laptop.json");
  await expect(fluency).toContainText("Overall:");
  await expect(fluency).toContainText("Coaching tips from the extension");
  const after = await page.locator("main h2").allTextContents();
  expect(after.indexOf("Your AI Fluency file")).toBeLessThan(after.indexOf("Your files"));
  await expect(row.getByRole("button", { name: /Remove/ })).toHaveCount(1);
  await expect(row.getByRole("button", { name: "Add another AI Fluency file" })).toBeVisible();
  // The same file twice is refused.
  await loadInRow(page, "AI Fluency file", "test-data/numbers-and-privacy/fluency-work-laptop.json");
  await expect(page.getByText(/is already loaded/)).toBeVisible();
  await expectNoA11yIssues(page);

  const keep = page.getByRole("region", { name: "Keep your result" });
  await keep.getByLabel("Your team").fill("Kite");
  await keep.getByRole("button", { name: "Make my profile file" }).click();
  await page.getByRole("button", { name: "Download profile file" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("1 file: fluency-work-laptop.json");
  const [download] = await Promise.all([page.waitForEvent("download"), dialog.getByRole("button", { name: "Download" }).click()]);
  const file = JSON.parse(readFileSync((await download.path())!, "utf8")) as { profile: { fluency?: unknown[] } };
  expect(file.profile.fluency).toHaveLength(1);
});

test("the menu on every page brings you back to /me, also from today's views (decision 179)", async ({ page }) => {
  await page.goto("/#/explore");
  const menu = page.getByRole("navigation", { name: "Boards" });
  await menu.getByRole("link", { name: "Me", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Where am I with AI?" })).toBeVisible();
  await expect(menu.getByRole("link", { name: "Me", exact: true })).toHaveAttribute("aria-current", "page");
  await expectNoA11yIssues(page);
});
