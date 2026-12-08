import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { openDemo } from "./demo";

// Step A6: a kind note on your own profile when Copilot frustrates you or there is no time to practise.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
});

test("the wellbeing note shows on your own profile only, never on someone else's", async ({ page }) => {
  await page.goto("/#/explore");
  await openDemo(page);
  // The sample profile stands in for your own, and says Copilot often frustrates it.
  await page.getByRole("region", { name: "Demo" }).getByRole("button", { name: "Open the sample profile" }).click();
  const note = page.getByRole("complementary", { name: "A note for you" });
  await expect(note).toContainText("That's not on you.");
  const { violations } = await new AxeBuilder({ page }).include('[data-testid="wellbeing-note"]').withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);

  // With Experience switched off the frustration answer is not read: the note for "no time to practise" shows (n1 = 2).
  // With Time & enablement off too, nothing is read and no note shows (ADR-0015).
  await page.getByRole("tab", { name: "Settings" }).click();
  await page.getByRole("switch", { name: /^Experience/ }).click();
  await page.getByRole("tab", { name: "Profile & tips" }).click();
  await expect(note).toContainText("Little time to practise is common");
  await page.getByRole("tab", { name: "Settings" }).click();
  await page.getByRole("switch", { name: /^Time & enablement/ }).click();
  await page.getByRole("tab", { name: "Profile & tips" }).click();
  await expect(page.getByTestId("wellbeing-note")).toHaveCount(0);
  // Both back on, so the check below really tests the own-profile gate (ADR-0010), not switched-off sections.
  await page.getByRole("tab", { name: "Settings" }).click();
  await page.getByRole("switch", { name: /^Experience/ }).click();
  await page.getByRole("switch", { name: /^Time & enablement/ }).click();
  await page.getByRole("tab", { name: "Profile & tips" }).click();
  await expect(note).toContainText("That's not on you.");

  // A lead looking at another person's profile (each person view) never sees the note, even when it would apply.
  await page.getByRole("tab", { name: "Settings" }).click();
  await page.getByRole("radio", { name: /Each person/ }).click();
  await page.getByRole("tab", { name: "Profile & tips" }).click();
  await page.getByRole("combobox", { name: "Respondent" }).click();
  await page.getByRole("option", { name: /Jonas Peeters/ }).click();
  await expect(page.getByRole("heading", { name: "Jonas Peeters" })).toBeVisible();
  await expect(page.getByTestId("wellbeing-note")).toHaveCount(0);
});
