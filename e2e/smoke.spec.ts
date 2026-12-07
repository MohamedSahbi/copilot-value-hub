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
