import { expect, test } from "@playwright/test";
import { loadInRow } from "./your-files";

// A developer's whole path (Mohamed, 9 Dec, decision 179): arrive, answer, read the tips, load files, go to the full
// self-assessment and Profile & tips, and come back to "Where am I with AI?" from the menu with nothing lost.

test("a developer goes from /me to the full self-assessment and Profile & tips, and back, with nothing lost", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  await page.goto("/");
  await page.getByRole("link", { name: /Where am I with AI\?/ }).click();

  // Answer the six questions: the tips come right after the result.
  await page.getByRole("button", { name: "Answer six questions" }).click();
  const groups = page.getByRole("radiogroup");
  for (let i = 0; i < (await groups.count()); i++) await groups.nth(i).getByRole("radio").nth(2).check();
  await page.getByRole("button", { name: "See my result" }).click();
  const order = await page.locator("main h2").allTextContents();
  expect(order.indexOf("What to try next")).toBe(order.indexOf("Your result") + 1);
  await expect(page.getByRole("button", { name: "Answer the other 8 questions" })).toBeVisible();
  // One green button on the screen after answering too: the result's next step (U1).
  await expect(page.locator("main button.bg-primary")).toHaveText(["Answer the other 8 questions"]);

  // Your files load on this page.
  const fluency = page.getByRole("region", { name: "Your AI Fluency file" });
  await loadInRow(page, "AI Fluency file", "test-data/numbers-and-privacy/fluency-work-laptop.json");
  await expect(fluency).toContainText("Coaching tips from the extension");
  const keep = page.getByRole("region", { name: "Keep your result" });
  await keep.getByLabel("Your team").fill("Kite");
  await keep.getByLabel("Name (optional)").fill("Rowan Kite");
  await keep.getByRole("button", { name: "Make my profile file" }).click();

  // The full self-assessment starts with what you gave here.
  await keep.getByRole("link", { name: "Full self-assessment" }).click();
  await expect(page.getByRole("tab", { name: "Self-assessment" })).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#p-team")).toHaveValue("Kite");
  await expect(page.locator("#p-name")).toHaveValue("Rowan Kite");
  await expect(page.getByRole("button", { name: "Remove fluency-work-laptop.json" })).toBeVisible();

  // Back to /me from the menu: the result is still there.
  const menu = page.getByRole("navigation", { name: "Boards" });
  await menu.getByRole("link", { name: "Me", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Your result", exact: true })).toBeVisible();

  // Profile & tips opens your own profile.
  await page.getByRole("region", { name: "Keep your result" }).getByRole("link", { name: "Profile & tips" }).click();
  await expect(page.getByRole("tab", { name: "Profile & tips" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel")).toContainText("Rowan Kite");
  await menu.getByRole("link", { name: "Me", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Your result", exact: true })).toBeVisible();
});
