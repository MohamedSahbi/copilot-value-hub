import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { openDemo, costsOn } from "./demo";

// Cost on, as before B3a made it off by default (ADR-0040).
test.beforeEach(({ page }) => costsOn(page));

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
async function noIssues(page: Page, selector?: string) {
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));
  const builder = new AxeBuilder({ page }).withTags(WCAG);
  const { violations } = await (selector ? builder.include(selector) : builder).analyze();
  expect(violations.filter((v) => v.impact !== "minor").map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
});

test("Investment says what to do once per group, with its teams, and keeps the numbers in a table below", async ({ page }) => {
  await page.goto("/#/explore");
  await openDemo(page);
  await page.getByRole("tab", { name: "Investment" }).click();
  const next = page.getByRole("region", { name: "What to do next" });
  const scale = next.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Scale" }) });
  await expect(scale).toContainText("Customer Portal, Small teams combined");
  await expect(scale).toContainText("Keep the credits");
  // Each advice is said once, not once per team.
  await expect(next.getByText(/Keep the credits/)).toHaveCount(1);
  const table = page.getByRole("table", { name: "Usage, value, work context and quadrant per team" });
  await expect(table.getByRole("row", { name: /Small teams combined/ })).toContainText("Scale");
  await expect(table.getByText(/Keep the credits/)).toHaveCount(0);
  await noIssues(page);
});

test("costs per team can be switched off in Settings: no inputs, and the charts that need costs say so", async ({ page }) => {
  await page.goto("/#/explore");
  await openDemo(page);
  await page.getByRole("tab", { name: "Investment" }).click();
  await expect(page.getByText("Costs per team, this month")).toBeVisible();

  await page.getByRole("tab", { name: "Settings" }).click();
  await page.getByRole("switch", { name: /^Costs per team/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "Costs per team off." })).toBeAttached();
  await page.getByRole("tab", { name: "Investment" }).click();
  await expect(page.getByText("Costs per team, this month")).toHaveCount(0);
  await expect(page.getByText(/Costs per team are switched off for this Circle/)).toBeVisible();
  const roi = page.getByRole("region", { name: "Return on investment, as a range" });
  await expect(roi).toContainText("Needs costs per team, which are switched off for this Circle (Settings).");
  await noIssues(page);

  // A preference of the Circle: kept after a reload.
  await page.reload();
  await openDemo(page);
  await page.getByRole("tab", { name: "Investment" }).click();
  await expect(page.getByText("Costs per team, this month")).toHaveCount(0);
});

test("'On this page' lists the sections of the open tab and moves focus to the one picked", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/#/explore");
  await openDemo(page);
  await page.getByRole("tab", { name: "Investment" }).click();
  // Top right, in the sticky header beside the theme switch: where the eye lands first, and still there after scrolling.
  const opener = page.getByRole("banner").getByRole("button", { name: "On this page" });
  const box = (await opener.boundingBox())!;
  expect(box.y).toBeLessThan(56);
  expect(box.x).toBeGreaterThan(1280 / 2);
  await page.mouse.wheel(0, 2000);
  await expect(opener).toBeInViewport();
  await opener.click();
  const nav = page.getByRole("navigation", { name: "On this page" });
  await expect(nav.getByRole("button")).toHaveText(["What to do next", "Per team", "Value chain", "Paid vs active seats", "Training hours vs change in Fluency stage", "AI credits vs output", "Return on investment, as a range"]);
  await noIssues(page, '[data-slot="popover-content"]');
  await nav.getByRole("button", { name: "Return on investment, as a range" }).click();
  await expect(page.getByRole("heading", { name: "Return on investment, as a range" })).toBeFocused();
  await expect(page.getByRole("heading", { name: "Return on investment, as a range" })).toBeInViewport();

  // Another tab, its own sections.
  await page.getByRole("tab", { name: "Settings" }).click();
  await page.getByRole("button", { name: "On this page" }).click();
  await expect(nav.getByRole("button").first()).toHaveText("Your Circle");
});

test("on a very wide screen the list stays open in the right margin", async ({ page }) => {
  await page.setViewportSize({ width: 1800, height: 900 });
  await page.goto("/#/explore");
  await openDemo(page);
  await page.getByRole("tab", { name: "Investment" }).click();
  const nav = page.getByRole("navigation", { name: "On this page" });
  await expect(nav).toBeVisible();
  await expect(page.getByRole("button", { name: "On this page" })).toBeHidden();
  await expect(nav.getByRole("button", { name: "What to do next" })).toHaveAttribute("aria-current", "location");
  await noIssues(page);
});
