import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// A0b part 1 (ADR-0045): a person can have a GitHub handle, a work email or both; the list of direct reports and the
// profiles match on either. The browser keeps the handle, never the email.
const DIR = "test-data/work-email";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
});

async function noSeriousIssues(page: Page, include?: string) {
  const builder = new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]);
  const { violations } = await (include ? builder.include(include) : builder).analyze();
  expect(violations.filter((v) => v.impact !== "minor").map((v) => v.id)).toEqual([]);
}

test("direct reports match on a handle or a work email, and Add to Circle keeps the email", async ({ page }) => {
  await page.goto("/#/explore");
  await page.locator('input[type="file"]').first().setInputFiles(
    ["team-pack-plover-reports.json", "profile-kestrel-email-only.json", "profile-gull-handle-and-email.json", "profile-snipe-not-on-list.json"].map((f) => `${DIR}/${f}`),
  );
  await page.getByRole("tab", { name: "Files & data" }).click();
  const box = page.getByTestId("waiting-for");
  await expect(box).toContainText("2 of 3 direct reports shared.");
  await expect(box).toContainText("Waiting for: rail-dev-sample");
  await expect(page.getByRole("columnheader", { name: "GitHub handle and work email" })).toBeVisible();
  await expect(page.getByRole("row", { name: /Kes Example/ })).toContainText("kestrel.sample@example.com");
  await noSeriousIssues(page);

  await page.getByRole("button", { name: "Add to Circle: snipe-dev-sample" }).click();
  await expect(box).toContainText("3 of 4");

  await page.getByRole("tab", { name: "Settings" }).click();
  const list = page.getByRole("region", { name: "Your Circle" }).getByLabel("Your direct reports");
  await expect(list).toHaveValue("kestrel-dev-sample kestrel.sample@example.com\ngull.sample@example.com\nrail-dev-sample\nsnipe-dev-sample snipe.sample@example.com");
  await list.fill("rail-dev-sample\nplover-new@example.com\n<x>");
  await list.blur();
  await expect(page.getByText("Not GitHub handles or work emails, left out: <x>.")).toBeVisible();
  await noSeriousIssues(page, "#circle-h");
  expect(await page.evaluate(() => localStorage.getItem("cvh:settings"))).not.toContain("example.com");
});

test("the Self-assessment takes an optional work email, checks it, and the browser doesn't keep it", async ({ page }) => {
  await page.goto("/#/explore");
  await page.getByRole("button", { name: "Start the self-assessment" }).click();
  const email = page.getByLabel("Work email (optional)");
  await email.fill("not-an-email");
  await expect(page.getByText("That isn't an email address")).toBeVisible();
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await noSeriousIssues(page, "#sec-about");
  await email.fill("you.sample@example.com");
  await expect(page.getByText("Links your answers to other AI tools that name people by email.")).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Start the self-assessment" }).click();
  await expect(page.getByLabel("Work email (optional)")).toHaveValue("");
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain("example.com");
});
