import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { openDemo } from "./demo";

// Step A5: the value chain charts have a keyboard-reachable hover layer, and dark mode is checked on screen.
async function noIssues(page: Page) {
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.filter((v) => v.impact !== "minor").map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
}

async function openCharts(page: Page) {
  await page.goto("/");
  await openDemo(page);
  await page.getByRole("tab", { name: "Investment" }).click();
  await expect(page.getByRole("heading", { name: "Value chain" })).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
});

test("a chart dot shows its numbers on hover and on keyboard focus, and Escape hides them", async ({ page }) => {
  await openCharts(page);
  const chart = page.getByRole("group", { name: "AI credits vs lines added" });
  const dots = chart.getByTestId("chart-dot");
  await expect(dots.first()).toBeVisible();
  const name = (await dots.first().getAttribute("aria-label"))!;
  expect(name).toMatch(/^.+: AI credits per person .+, Lines added per person .+/);
  const team = name.split(":")[0];

  // Keyboard: Tab reaches the dot, and the tooltip names the team and both numbers.
  await dots.first().focus();
  const tip = page.getByTestId("chart-tooltip");
  await expect(tip).toBeVisible();
  await expect(tip).toContainText(team);
  await expect(tip).toContainText("lines added per person");
  await expect(tip).toContainText("AI credits per person");
  await expect(dots.first()).toHaveAttribute("aria-describedby", (await tip.getAttribute("id"))!);
  await noIssues(page);
  await page.keyboard.press("Escape");
  await expect(tip).toHaveCount(0);

  // Pointer: hovering the dot shows the same tooltip; leaving the chart hides it.
  // Aim at the dot's hit area (the group's centre can fall between the dot and its label).
  await dots.first().locator("circle").first().hover();
  await expect(tip).toContainText(team);
  await page.mouse.move(0, 0);
  await expect(tip).toHaveCount(0);
});

test("dark mode: the charts use the dark chart colours, pass contrast checks, and are captured for a look", async ({ page }, testInfo) => {
  await page.addInitScript(() => localStorage.setItem("cvh:theme", "dark"));
  await openCharts(page);
  await expect(page.locator("html")).toHaveClass(/dark/);
  const colours = await page.evaluate(() => {
    const css = getComputedStyle(document.documentElement);
    return { viz1: css.getPropertyValue("--viz-1").trim(), mid: css.getPropertyValue("--viz-mid").trim() };
  });
  expect(colours).toEqual({ viz1: "#338ced", mid: "#4a4a4a" });
  // A dot is drawn in the dark step of the blue, ringed in the card colour so it stands off the dark surface.
  const dot = page.getByRole("group", { name: "AI credits vs lines added" }).getByTestId("chart-dot").first().locator("circle").nth(2);
  expect(await dot.evaluate((c) => getComputedStyle(c).fill)).toBe("rgb(51, 140, 237)");
  await noIssues(page);

  // Screenshots of each chart card, attached to the report so a person can look at them (CI keeps them on failure).
  for (const title of ["Paid vs active seats", "AI credits vs output", "Return on investment, as a range"]) {
    const card = page.getByRole("region", { name: title });
    await card.scrollIntoViewIfNeeded();
    await testInfo.attach(`dark-${title}.png`, { body: await card.screenshot(), contentType: "image/png" });
  }
  // The tooltip reads on the dark surface too.
  await page.getByRole("group", { name: "AI credits vs lines added" }).getByTestId("chart-dot").first().focus();
  await expect(page.getByTestId("chart-tooltip")).toBeVisible();
  await noIssues(page);
});
