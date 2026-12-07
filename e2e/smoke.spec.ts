import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const TABS = ["Team board", "Investment", "Self-assessment", "Profile & tips", "Split metrics", "Settings", "Files & data"];

for (const name of TABS) {
  test(`${name} tab opens without errors or serious accessibility issues`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

    // Skip the one-time leader guide so it doesn't cover the page.
    await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
    await page.goto("/");
    await page.getByRole("tab", { name }).click();
    await expect(page.getByRole("tab", { name })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tabpanel")).toBeVisible();

    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    const serious = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
    expect(errors, "console or page errors").toEqual([]);
  });
}

test("leader guide dialog has no serious accessibility issues and returns focus when closed", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  await page.goto("/");
  const opener = page.getByRole("button", { name: "Before you read this board" });
  await opener.click();
  const dialog = page.getByRole("dialog", { name: "Before you read this board" });
  await expect(dialog).toBeVisible();

  const { violations } = await new AxeBuilder({ page }).include('[role="dialog"]').withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const serious = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);

  await dialog.getByRole("button", { name: "Skip for now" }).click();
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
});

test("leader guide opens by itself on the first visit", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("dialog", { name: "Before you read this board" })).toBeVisible();
});
