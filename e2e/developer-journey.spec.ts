import { expect, test } from "@playwright/test";
import { expectNoA11yIssues } from "./a11y";
import { loadInRow } from "./your-files";

// A developer's whole path on one page (B5a, layout A picked by the owner on 11 Dec): arrive, answer, read the tips,
// load files, answer the four more questions the KPIs need, tick a tip, keep it all in the profile file, leave for
// another board and come back to "Where am I with AI?" from the menu with nothing lost. B5a PR 2: one "Your tips" card,
// picked from the answers and files, with each tip's steps in a dialog.

test("a developer answers, adds files and the more questions on /me, leaves and comes back with nothing lost", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  await page.goto("/");
  await page.getByRole("link", { name: /Where am I with AI\?/ }).click();

  // Answer the six questions: the tips come right after the result.
  await page.getByRole("button", { name: "Answer six questions" }).click();
  const groups = page.getByRole("radiogroup");
  for (let i = 0; i < (await groups.count()); i++) await groups.nth(i).getByRole("radio").nth(2).check();
  await page.getByRole("button", { name: "See my result" }).click();
  const order = await page.locator("main h2").allTextContents();
  expect(order.findIndex((h) => h.startsWith("Your tips"))).toBe(order.indexOf("Your result") + 1);
  const tips = page.getByRole("region", { name: /^Your tips/ });
  // Each tip says which answer or file picked it; without a profile there is nothing to tick yet.
  await expect(tips).toContainText("Your answer");
  await expect(tips).toContainText("Make your profile file below to tick tips as done.");
  await expect(tips.getByRole("checkbox")).toHaveCount(0);
  // One green button on the screen after answering too: the result's next step (U1).
  await expect(page.locator("main button.bg-primary")).toHaveText(["Answer the other 8 questions"]);
  // No AI Fluency card yet: the result says what fills it (Q2, F9).
  await expect(page.getByRole("region", { name: "Your AI Fluency file" })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Your result", exact: true })).toContainText("Add your AI Fluency file in Your files");

  // Your files load on this page; the AI Fluency card appears with its stages.
  await expect(tips).toContainText("Install the AI Engineering Fluency extension");
  await loadInRow(page, "AI Fluency file", "test-data/numbers-and-privacy/fluency-work-laptop.json");
  await expect(page.getByRole("region", { name: "Your AI Fluency file" })).toContainText("Coaching tips from the extension");
  // With the file loaded, the tip that asks for it goes.
  await expect(tips).not.toContainText("Install the AI Engineering Fluency extension");

  // The four more questions, on this page (question bank 3): no second form elsewhere.
  const more = page.getByRole("region", { name: "More questions: your time and how it feels" });
  await expect(more).toContainText("4 questions, then 4 about your situation (3 optional)");
  await more.getByRole("button", { name: "Answer 8 more questions" }).click();
  // The form shows on its own, like the six questions: one green button at a time (B5a PR 2).
  await expect(page.getByRole("region", { name: "Your result", exact: true })).toHaveCount(0);
  await expect(page.locator("main button.bg-primary")).toHaveText(["Save my answers"]);
  await more.getByRole("radio", { name: "More than 8 hours" }).first().check();
  await more.getByRole("spinbutton").fill("12");
  await more.getByRole("radio", { name: "Agree", exact: true }).check();
  await more.getByRole("radiogroup").nth(2).getByRole("radio", { name: "1–2 hours" }).check();
  await more.getByRole("radiogroup").nth(3).getByRole("radio", { name: "Under 1 hour" }).check();
  await expect(more.getByRole("heading", { name: "Your situation: context for your numbers, not a score" })).toBeVisible();
  await more.getByRole("radio", { name: "Heavier on admin, meetings or support" }).check();
  await more.getByRole("checkbox", { name: "Protected time to practise" }).check();
  await more.getByRole("textbox").first().fill("Tests for a new service in an hour");
  await expectNoA11yIssues(page);
  await more.getByRole("button", { name: "Save my answers" }).click();
  await expect(more).toContainText("More than 8 hours (about 12 hours)");
  await expect(more).toContainText('"Tests for a new service in an hour"');
  await expect(more).not.toContainText("Biggest frustration");
  await expect(more.getByRole("link", { name: "Time saved" })).toBeVisible();
  // The answers feed the tips: a month that wasn't typical shows one tip, and learning time under an hour asks for a slot.
  await expect(tips).toContainText("Last month wasn't typical for you, so one tip is enough for now.");
  await expect(tips.getByRole("listitem")).toHaveCount(1);
  await tips.getByRole("button", { name: /^Show \d+ more tips?$/ }).click();
  await expect(tips).toContainText("Time to learn and practise: under 1 hour a week.");
  await expectNoA11yIssues(page);
  await page.screenshot({ path: test.info().outputPath("me-joined.png"), fullPage: true });

  // Keep it: the profile file made here holds the answers (the five asked of everyone, the number of hours, what would help and a win).
  const keep = page.getByRole("region", { name: "Keep your result" });
  await keep.getByLabel("Your team").fill("Kite");
  await keep.getByLabel("Name (optional)").fill("Rowan Kite");
  await keep.getByRole("button", { name: "Make my profile file" }).click();
  // With your profile, tips can be ticked: in the row, or with Done in the tip's dialog.
  await expect(tips).toContainText("Tick what you did; it stays in your profile file.");
  const slot = tips.getByRole("listitem").filter({ hasText: "Book a fixed practice slot" });
  await slot.getByRole("button", { name: /How to try it/ }).click();
  const tipDialog = page.getByRole("dialog", { name: "Book a fixed practice slot" });
  await expect(tipDialog).toContainText("You'll know it worked when:");
  await expect(tipDialog).toContainText("More questions");
  await expectNoA11yIssues(page, '[role="dialog"]');
  await page.screenshot({ path: test.info().outputPath("me-tip-dialog.png") });
  await tipDialog.getByRole("button", { name: "Done" }).click();
  await expect(tipDialog).toHaveCount(0);
  await expect(tips.getByRole("checkbox", { name: "Done: Book a fixed practice slot" })).toBeChecked();
  await tips.screenshot({ path: test.info().outputPath("me-tips.png") });
  await keep.getByRole("button", { name: "Download profile file" }).click();
  await expect(page.getByRole("dialog")).toContainText("8, including any comments you wrote");
  await expect(page.getByRole("dialog")).toContainText("Tip ticks1, for you only");
  await page.keyboard.press("Escape");

  // Leave for another board and come back from the menu: the result and the answers are still there.
  const menu = page.getByRole("navigation", { name: "Boards" });
  await menu.getByRole("link", { name: "Value" }).click();
  await menu.getByRole("link", { name: "Me", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Your result", exact: true })).toBeVisible();
  await expect(more).toContainText("More than 8 hours (about 12 hours)");
  await expect(page.getByRole("button", { name: "Change my answers" })).toBeVisible();
  await expect(tips.getByRole("checkbox", { name: "Done: Book a fixed practice slot" })).toBeChecked();
});

test("the /me demo shows the invented developer's AI Fluency file and more answers", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  await page.goto("/#/me");
  await page.getByRole("button", { name: "Try the demo" }).click();
  await expect(page.getByRole("region", { name: "Your AI Fluency file" })).toContainText("Customisation");
  const more = page.getByRole("region", { name: "More questions: your time and how it feels" });
  await expect(more).toContainText("2–4 hours");
  await expect(more.getByRole("button")).toHaveCount(0);
  await expectNoA11yIssues(page);
  await page.screenshot({ path: test.info().outputPath("me-demo.png"), fullPage: true });
});
