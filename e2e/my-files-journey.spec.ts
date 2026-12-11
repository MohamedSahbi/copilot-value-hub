import { expect, test } from "@playwright/test";
import { expectNoA11yIssues } from "./a11y";
import { fileRow, yourFiles } from "./your-files";

// A developer's path with the kit's folder (decision 183): arrive on "Where am I with AI?", find how to fill the folder,
// load it in one pick, see every card filled, go to Profile & tips and come back with nothing lost.

test("a developer loads their whole folder on /me in one pick, and keeps it when they come back", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  await page.goto("/");
  await page.getByRole("link", { name: /Where am I with AI\?/ }).click();

  // Arrive: "Your files" names every file the page takes, and with nothing loaded the kit's skill comes first (U1).
  const files = yourFiles(page);
  for (const name of ["Your profile file", "AI Fluency file", "GitHub Copilot usage export"] as const) await expect(fileRow(page, name)).toContainText("Not loaded");
  const load = files.getByTestId("load-my-files");
  await expect(load.getByRole("link", { name: "Download the kit" })).toHaveAttribute("href", /delivery-kit\/copilot-value-hub\.zip$/);
  await expect(load).toContainText("gather my files for Copilot Value Hub");
  await expect(load).toContainText("org admin");
  await expect(load.getByRole("button", { name: "Load my files" })).toBeVisible();
  // One green button on the screen: your step in the top card (U1, DESIGN.md).
  await expect(page.locator("main button.bg-primary")).toHaveCount(1);
  await expect(page.locator("main button.bg-primary")).toHaveText("Answer six questions");
  await page.screenshot({ path: test.info().outputPath("my-files-journey-empty.png"), fullPage: true });

  // Act: pick the kit's whole folder. Hidden copies and the team's delivery file are left out unread.
  await load.locator('input[type="file"]').setInputFiles("test-data/load-my-files/copilot-value-hub-data");
  await page.getByRole("button", { name: "Yes, it's mine" }).click();
  await expect(page.getByText("Loaded your profile file (with 1 older result), 2 AI Fluency files and 1 usage export.")).toBeVisible();
  await expect(page.getByText(/Not used on this page: 1 profile file of someone else, 1 team pack \(load it in Files & data\) and delivery\.csv\./)).toBeVisible();

  // Every card is filled: the newest result, the change since the older one, your phase and your AI Fluency files.
  await expect(page.getByRole("heading", { name: "Your result", exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Change since last time" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Your phase: how much work you hand to AI" })).toContainText("Delegate");
  await expect(page.getByRole("region", { name: "Your AI Fluency file" })).toContainText("Overall:");
  // "Your files" stays where it was: every row loaded, each file with its own Remove, "Add another", and the kit folded away.
  for (const name of ["Your profile file", "AI Fluency file", "GitHub Copilot usage export"] as const) await expect(fileRow(page, name)).toContainText("Loaded");
  await expect(fileRow(page, "Your profile file")).toContainText("Rowan Example, Kite: 2 results");
  const fluency = fileRow(page, "AI Fluency file");
  await expect(fluency.getByRole("button", { name: "Remove fluency-work-laptop.json" })).toBeVisible();
  await expect(fluency.getByRole("button", { name: "Remove fluency-home-laptop.json" })).toBeVisible();
  await expect(fluency.getByRole("button", { name: "Add another AI Fluency file" })).toBeVisible();
  await expect(load.getByRole("link", { name: "Download the kit" })).toBeHidden();
  await expect(load.getByRole("button", { name: "No folder yet? Fill it with your AI agent" })).toBeVisible();
  await expect(load.getByRole("button", { name: "Load my files" })).toBeVisible();

  await expectNoA11yIssues(page);
  await page.screenshot({ path: test.info().outputPath("my-files-journey-loaded.png"), fullPage: true });

  // Leave for Profile & tips and come back from the menu: everything is still there.
  await page.getByRole("region", { name: "Keep your result" }).getByRole("link", { name: "Profile & tips" }).click();
  await expect(page.getByRole("tabpanel")).toContainText("Rowan Example");
  await page.getByRole("navigation", { name: "Boards" }).getByRole("link", { name: "Me", exact: true }).click();
  await expect(page.getByRole("region", { name: "Change since last time" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Your phase: how much work you hand to AI" })).toContainText("Delegate");
});
