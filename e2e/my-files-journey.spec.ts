import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// A developer's path with the kit's folder (decision 183): arrive on "Where am I with AI?", find how to fill the folder,
// load it in one pick, see every card filled, go to Profile & tips and come back with nothing lost.

test("a developer loads their whole folder on /me in one pick, and keeps it when they come back", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  await page.goto("/");
  await page.getByRole("link", { name: /Where am I with AI\?/ }).click();

  // Arrive: "Add your data" offers the one button, and how to fill the folder with the kit.
  const data = page.getByRole("region", { name: "Add your data" });
  const load = data.getByTestId("load-my-files");
  await expect(load.getByRole("button", { name: "Load my files" })).toBeVisible();
  await load.getByRole("button", { name: "No folder yet? Fill it with your AI agent" }).click();
  await expect(load.getByRole("link", { name: "Download the kit" })).toHaveAttribute("href", /delivery-kit\/copilot-value-hub\.zip$/);
  await expect(load).toContainText("gather my files for Copilot Value Hub");
  await expect(load).toContainText("org admin");

  // Act: pick the kit's whole folder. Hidden copies and the team's delivery file are left out unread.
  await load.locator('input[type="file"]').setInputFiles("test-data/load-my-files/copilot-value-hub-data");
  await page.getByRole("button", { name: "Yes, it's mine" }).click();
  await expect(page.getByText("Loaded your profile file (with 1 older result), 2 AI Fluency files and 1 usage export.")).toBeVisible();
  await expect(page.getByText(/Not used on this page: 1 profile file of someone else, 1 team pack \(load it in Files and data\) and delivery\.csv\./)).toBeVisible();

  // Every card is filled: the newest result, the change since the older one, your phase and your AI Fluency files.
  await expect(page.getByRole("heading", { name: "Your result", exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Change since last time" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Your phase", exact: true })).toContainText("Delegate");
  const fluency = page.getByRole("region", { name: "Your AI Fluency file" });
  await expect(fluency.getByRole("button", { name: "Remove fluency-work-laptop.json" })).toBeVisible();
  await expect(fluency.getByRole("button", { name: "Remove fluency-home-laptop.json" })).toBeVisible();
  // Nothing waits for a file now, so "Load my files" moves next to your profile file.
  await expect(data).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Keep your result" }).getByRole("button", { name: "Load my files" })).toBeVisible();

  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.filter((v) => v.impact !== "minor").map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
  await page.screenshot({ path: "test-results/my-files-journey-loaded.png", fullPage: true });

  // Leave for Profile & tips and come back from the menu: everything is still there.
  await page.getByRole("region", { name: "Keep your result" }).getByRole("link", { name: "Profile & tips" }).click();
  await expect(page.getByRole("tabpanel")).toContainText("Rowan Example");
  await page.getByRole("navigation", { name: "Boards" }).getByRole("link", { name: "Me", exact: true }).click();
  await expect(page.getByRole("region", { name: "Change since last time" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Your phase", exact: true })).toContainText("Delegate");
});
