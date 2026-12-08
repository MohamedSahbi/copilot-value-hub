import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { openDemo } from "./demo";

const TABS = ["Team board", "Investment", "Self-assessment", "Profile & tips", "Split metrics", "Settings", "Files & data"];

for (const name of TABS) {
  test(`${name} tab opens without errors or moderate, serious or critical accessibility issues`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

    // Skip the one-time leader guide so it doesn't cover the page.
    await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
    // Team level (the default) shows no one else's profile, so open Profile & tips as "each person" to check a full profile.
    await page.goto(name === "Profile & tips" ? "/#/?circle=Sample&view=person" : "/#/explore");
    await openDemo(page);
    await page.getByRole("tab", { name }).click();
    await expect(page.getByRole("tab", { name })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tabpanel")).toBeVisible();

    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    const serious = violations.filter((v) => v.impact === "moderate" || v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
    expect(errors, "console or page errors").toEqual([]);
  });
}

test("leader guide dialog has no moderate, serious or critical accessibility issues and returns focus when closed", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  await page.goto("/#/explore");
  await openDemo(page);
  const opener = page.getByRole("button", { name: "Before you read this board" });
  await opener.click();
  const dialog = page.getByRole("dialog", { name: "Before you read this board" });
  await expect(dialog).toBeVisible();

  const { violations } = await new AxeBuilder({ page }).include('[role="dialog"]').withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const serious = violations.filter((v) => v.impact === "moderate" || v.impact === "serious" || v.impact === "critical");
  expect(serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);

  await dialog.getByRole("button", { name: "Skip for now" }).click();
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
});

test("leader guide shows one short situation at a time and fits a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto("/#/explore");
  await page.getByRole("button", { name: "Try the demo" }).click();
  const dialog = page.getByRole("dialog", { name: "Before you read this board" });
  await expect(dialog).toBeVisible();
  for (let i = 1; i <= 3; i++) {
    await expect(dialog.getByTestId("leader-check-step")).toHaveText(`${i} of 3`);
    await expect(dialog.getByRole("group")).toHaveCount(1);
    // No scrolling needed on a small phone, even with the answer shown.
    await dialog.getByRole("group").getByRole("button").first().click();
    await expect(dialog.getByRole("status")).toBeVisible();
    const fits = await dialog.evaluate((el) => el.scrollHeight <= el.clientHeight);
    expect(fits, `situation ${i} fits without scrolling`).toBe(true);
    if (i < 3) {
      await dialog.getByRole("button", { name: "Next", exact: true }).click();
      await expect(dialog.locator("#lc-q")).toBeFocused();
    }
  }
  await dialog.getByRole("button", { name: "Open the board" }).click();
  await expect(dialog).toBeHidden();
});

test("leader guide opens by itself on the first visit and returns focus when closed", async ({ page }) => {
  await page.goto("/#/explore");
  // Not on the landing page: it opens once there is a board to read.
  await expect(page.getByRole("dialog", { name: "Before you read this board" })).toHaveCount(0);
  await page.getByRole("button", { name: "Try the demo" }).click();
  const dialog = page.getByRole("dialog", { name: "Before you read this board" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Skip for now" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("button", { name: "Before you read this board" })).toBeFocused();
});

test.describe("Circle and visibility", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  });

  test("Settings sets up a Circle at team level by default, with the coaching note and an invite link", async ({ page }) => {
    await page.goto("/#/explore");
    await openDemo(page);
    await page.getByRole("tab", { name: "Settings" }).click();
    const circle = page.getByRole("region", { name: "Your Circle" });
    await expect(circle.getByRole("radio", { name: /Team level/ })).toBeChecked();
    await expect(circle).toContainText("This is a coaching tool, not an audit tool.");
    await expect(circle.getByRole("button", { name: "Copy" })).toBeDisabled();

    await circle.getByLabel("Circle name").fill("Platform");
    await circle.getByLabel("Circle name").blur();
    await circle.getByRole("radio", { name: /Each person/ }).click();
    await expect(circle.getByLabel("Invite link")).toHaveValue(/#\/\?circle=Platform&view=person&min=5$/);
    await expect(circle.getByRole("button", { name: "Copy" })).toBeEnabled();
  });

  test("an invite link opens the Self-assessment and says who sees the answers, before anything is shared", async ({ page }) => {
    await page.goto("/#/?circle=Platform&view=team");
    await openDemo(page);
    await expect(page.getByRole("tab", { name: "Self-assessment" })).toHaveAttribute("aria-selected", "true");
    const notice = page.getByRole("region", { name: "Who sees your answers" });
    await expect(notice).toContainText("You're sharing with Platform. Your lead chose team level");
    await expect(notice).toContainText("not your own answers");
    await expect(notice).toContainText("The profile file you send still holds your answers and any name you enter.");

    // A fresh page load, so the app reads the new invite.
    await page.goto("about:blank");
    await page.goto("/#/?circle=Platform&view=person");
    await openDemo(page);
    await expect(page.getByRole("region", { name: "Who sees your answers" })).toContainText("they'll see your name and your answers");
  });

  test("an invite link that names a view the app doesn't know is ignored", async ({ page }) => {
    await page.goto("/#/?circle=Platform&view=everyone");
    await openDemo(page);
    await expect(page.getByRole("tab", { name: "Team board" })).toHaveAttribute("aria-selected", "true");
    await page.getByRole("tab", { name: "Self-assessment" }).click();
    await expect(page.getByRole("region", { name: "Who sees your answers" })).toContainText("Only you, until you send your profile file to someone.");
  });

  test("team level hides names and single profiles; each person shows them", async ({ page }) => {
    await page.goto("/#/explore");
    await openDemo(page);
    const people = page.getByRole("region", { name: /Respondents/ });
    await expect(people).toContainText("names and single profiles are not shown");
    await expect(people.getByRole("button")).toHaveCount(0);

    await page.getByRole("tab", { name: "Profile & tips" }).click();
    await expect(page.getByText("No profile of yours yet")).toBeVisible();
    await expect(page.getByRole("combobox", { name: "Respondent" })).toHaveCount(0);

    await page.getByRole("tab", { name: "Files & data" }).click();
    await expect(page.getByRole("button", { name: "Profile", exact: true })).toHaveCount(0);
    await expect(page.getByRole("columnheader", { name: "Overall" })).toHaveCount(0);

    await page.getByRole("tab", { name: "Settings" }).click();
    await page.getByRole("radio", { name: /Each person/ }).click();
    await page.getByRole("tab", { name: "Team board" }).click();
    await expect(people.getByRole("button").first()).toBeVisible();
    await page.getByRole("tab", { name: "Profile & tips" }).click();
    await expect(page.getByRole("combobox", { name: "Respondent" })).toBeVisible();
  });
});

test("section links on the Self-assessment move to the section, not to 'Page not found'", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  await page.goto("/#/explore");
  await openDemo(page);
  await page.getByRole("tab", { name: "Self-assessment" }).click();
  const nav = page.getByRole("navigation", { name: "Assessment sections" });
  await nav.getByRole("link").nth(2).click();
  await expect(page.getByText("Page not found")).toHaveCount(0);
  await expect(page.getByRole("tab", { name: "Self-assessment" })).toHaveAttribute("aria-selected", "true");
  const id = await nav.getByRole("link").nth(2).getAttribute("href");
  expect(id).toMatch(/^#sec-/);
  await expect(page.locator(id ?? "")).toBeFocused();

  // The skip link has the same fix.
  await page.getByRole("link", { name: "Skip to content" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Page not found")).toHaveCount(0);
  await expect(page.locator("#work")).toBeFocused();
});

test("a Self-assessment section link opened in a new tab lands on that section, not on 'Page not found' (PR #20 review)", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  await page.goto("/#/explore");
  await openDemo(page);
  await page.getByRole("tab", { name: "Self-assessment" }).click();
  const href = await page.getByRole("navigation", { name: "Assessment sections" }).getByRole("link").nth(2).getAttribute("href");
  expect(href).toMatch(/^#sec-/);
  // What "Open in new tab" does: load the page with the link's address.
  const fresh = await page.context().newPage();
  await fresh.goto(`/${href}`);
  await expect(fresh.getByText("Page not found")).toHaveCount(0);
  await expect(fresh.getByRole("tab", { name: "Self-assessment" })).toHaveAttribute("aria-selected", "true");
  await expect(fresh.locator(href!)).toBeFocused();
  expect(new URL(fresh.url()).hash).toBe("#/explore");
});

for (const width of [1280, 1024]) {
  test(`Score by team shows every column at ${width} px, with no sideways scrolling`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/#/explore");
    await openDemo(page);
    const wrap = page.getByTestId("score-table");
    await expect(wrap.getByRole("columnheader", { name: "Overall" })).toBeVisible();
    const { scroll, client } = await wrap.evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }));
    expect(scroll).toBeLessThanOrEqual(client);
    await expect(wrap.getByRole("columnheader", { name: "Overall" })).toBeInViewport();
  });
}

test("Score by team still fits at 1024 px with the usage export loaded (its widest, with 'Active in metrics')", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  await page.setViewportSize({ width: 1024, height: 900 });
  await page.goto("/#/explore");
  await openDemo(page);
  await page.getByRole("tab", { name: "Files & data" }).click();
  await page.locator('input[type="file"]').setInputFiles("test-data/numbers-and-privacy/usage-customer-portal-no-credits.ndjson");
  await expect(page.getByRole("table", { name: "Usage metrics per GitHub user" })).toBeVisible();
  await page.getByRole("tab", { name: "Team board" }).click();
  const wrap = page.getByTestId("score-table");
  await expect(wrap.getByRole("columnheader", { name: "Active in metrics" })).toBeVisible();
  const { scroll, client } = await wrap.evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }));
  expect(scroll).toBeLessThanOrEqual(client);
});
