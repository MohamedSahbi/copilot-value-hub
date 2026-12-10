import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Step B3a: the VP board, `/value` (ADR-0038, ADR-0040, ADR-0044; decisions 201–204). Test data: test-data/value-board/.
// The whole path (AGENTS.md, Consistency): arrive, try the demo, turn cost on, set the share, leave the demo,
// load your own files, add a value story, export one page, leave and come back.

async function noSeriousIssues(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const serious = violations.filter((v) => v.impact === "moderate" || v.impact === "serious" || v.impact === "critical");
  expect(serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
}

test("a VP reads the demo, sets the share of saved time, then loads their own files and adds a value story", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    localStorage.setItem("cvh:leader-check-seen", "1");
    (window as unknown as { printed: number }).printed = 0;
    window.print = () => { (window as unknown as { printed: number }).printed += 1; };
  });
  await page.goto("/");
  await page.getByRole("link", { name: /Is AI paying off\?/ }).click();
  const h1 = page.getByRole("heading", { level: 1 });
  await expect(h1).toHaveText("Is AI paying off?");
  await expect(h1).toBeFocused();

  // Nothing loaded: your own step first, then the demo (decision 142), and the files the board takes are named.
  await expect(page.getByRole("heading", { name: "Nothing is loaded yet" })).toBeVisible();
  await expect(page.getByText(/delivery file \(CSV/).first()).toBeVisible();
  const own = await page.getByRole("link", { name: "Load your own files" }).boundingBox();
  const demo = await page.getByRole("button", { name: "Try the demo" }).boundingBox();
  expect(own!.x).toBeLessThan(demo!.x);
  await noSeriousIssues(page);
  await page.screenshot({ path: "test-results/value-1-empty.png", fullPage: true });

  // The demo stays on this board: four changes in words, the three sections, and cost off by default (ADR-0040).
  await page.getByRole("button", { name: "Try the demo" }).click();
  await expect(page.getByRole("region", { name: "Demo" })).toBeVisible();
  await expect(page.getByTestId("headline-output")).toContainText("% more");
  await expect(page.getByTestId("headline-lead")).toContainText("% faster");
  await expect(page.getByTestId("headline-saved")).toContainText("Time people say they save");
  for (const name of ["What changed", "What people say", "What it costs"]) await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
  await expect(page.getByTestId("stories")).toContainText("3 stories");
  await expect(page.getByTestId("cost-off")).toBeVisible();
  await expect(page.getByText("EUR this month")).toHaveCount(0);
  await noSeriousIssues(page);
  await page.screenshot({ path: "test-results/value-2-demo.png", fullPage: true });

  // Turn cost on in Settings, come back by the menu: break-even shows, and no return until the share is set (AT-07).
  await page.getByRole("navigation", { name: "More" }).getByRole("link", { name: "Settings" }).click();
  await page.getByRole("switch", { name: /Costs per team/ }).click();
  await page.getByRole("link", { name: "Value", exact: true }).click();
  await expect(page.getByTestId("break-even")).toContainText("Break-even:");
  await expect(page.getByTestId("roi-none")).toBeVisible();
  await page.getByRole("button", { name: "50%" }).click();
  await expect(page.getByTestId("roi")).toContainText("Between");
  await expect(page.getByRole("button", { name: "50%" })).toHaveAttribute("aria-pressed", "true");
  await noSeriousIssues(page);
  await page.screenshot({ path: "test-results/value-3-cost.png", fullPage: true });
  await page.getByLabel("Share of saved time that becomes delivered work").fill("120");
  await expect(page.getByText("Type a whole number from 1 to 100.")).toBeVisible();
  await expect(page.getByTestId("roi")).toHaveCount(0);

  // Leave the demo: back to the empty board.
  await page.getByRole("button", { name: "Leave the demo" }).click();
  await expect(page.getByRole("heading", { name: "Nothing is loaded yet" })).toBeVisible();

  // Own files, loaded in Files and data, the place every board points to.
  await page.getByRole("link", { name: "Load your own files" }).click();
  await page.locator('input[type="file"]').first().setInputFiles([
    "test-data/adapter-layer/team-pack-osprey-profiles.json",
    "test-data/team-board/usage-osprey-september.ndjson",
    "test-data/team-board/usage-osprey-october-november.ndjson",
    "test-data/value-board/delivery-osprey-13-weeks.csv",
  ]);
  await expect(page.getByText(/delivery data for 1 team/).first()).toBeVisible();
  await page.getByRole("link", { name: "Value", exact: true }).click();
  await expect(page.getByTestId("headline-output")).toContainText("50% more");
  await expect(page.getByTestId("headline-output")).toContainText("1.8 merged pull requests (PRs) a week, was 1.2.");
  await expect(page.getByTestId("headline-lead")).toContainText("30% faster");
  await expect(page.getByTestId("headline-failures")).toContainText("Same");
  await expect(page.getByTestId("headline-saved")).toContainText("4 to 8 h");
  await expect(page.getByTestId("output")).toContainText("1.8 merged PRs a week per person, was 1.2");
  await expect(page.getByTestId("tile-movement")).toContainText("How much work people hand to AI");

  // A value story: typed as text, about a team, and removable.
  await expect(page.getByText("No story yet.")).toBeVisible();
  await page.getByRole("button", { name: "Add a value story" }).click();
  await page.getByLabel("Title").fill("Test gaps closed by an agent");
  await page.getByRole("combobox", { name: "Team" }).click();
  await page.getByRole("option", { name: "Osprey" }).click();
  await page.getByRole("combobox", { name: "Kind of value" }).click();
  await page.getByRole("option", { name: "Quality" }).click();
  await page.getByLabel("Value, low end").fill("1000");
  await page.getByLabel("Value, high end").fill("5000");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await noSeriousIssues(page);
  await page.getByRole("button", { name: "Save the story" }).click();
  await expect(page.getByTestId("stories")).toContainText("1 story");
  await expect(page.getByText("Osprey · Quality · 1,000 to 5,000")).toBeVisible();
  // Let the toast finish fading in, so axe checks its real colours.
  await expect(page.locator("[data-sonner-toast]").first()).toHaveCSS("opacity", "1");
  await noSeriousIssues(page);
  await page.screenshot({ path: "test-results/value-4-own-files.png", fullPage: true });

  // Export one page: the browser's print window.
  await page.getByRole("button", { name: "Export one page" }).click();
  expect(await page.evaluate(() => (window as unknown as { printed: number }).printed)).toBe(1);

  // Leave by a related board and come back: nothing is lost.
  await page.getByRole("navigation", { name: "Related boards" }).getByRole("link", { name: "How is my team doing?" }).click();
  await expect(h1).toHaveText("How is my team doing?");
  await page.getByRole("link", { name: "Value", exact: true }).click();
  await expect(page.getByText("Test gaps closed by an agent")).toBeVisible();
  await expect(page.getByTestId("headline-output")).toContainText("50% more");
  await page.getByRole("button", { name: "Remove the story \"Test gaps closed by an agent\"" }).click();
  await expect(page.getByText("No story yet.")).toBeVisible();
  expect(errors).toEqual([]);
});

test("the printed page leaves out the menu and the buttons", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  await page.goto("/#/value");
  await page.getByRole("button", { name: "Try the demo" }).click();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("button", { name: "Export one page" })).toBeHidden();
  await expect(page.getByRole("button", { name: "Add a value story" })).toBeHidden();
  await expect(page.getByRole("banner")).toBeHidden();
  await expect(page.getByTestId("tile-since")).toBeVisible();
});
