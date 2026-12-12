import { expect, test } from "@playwright/test";
import { openFilesAndData, openFileSection } from "./demo";
import { expectNoA11yIssues } from "./a11y";

// A0b part 2 (ADR-0047): the older views count agent edits written to files, not agent mode in chat.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
});

test("the usage table says Agent edits: agent mode in chat counts as chat", async ({ page }) => {
  await page.goto("/#/files");
  await page.locator('input[type="file"]').first().setInputFiles("test-data/agent-edits/usage-agent-mode-and-edits.ndjson");
  await openFilesAndData(page, "Usage export");
  await expect(page.getByRole("columnheader", { name: "Agent edits" })).toBeVisible();
  const row = (login: string) => page.getByRole("row").filter({ hasText: login });
  await expect(row("kite-dev-sample").getByRole("cell").nth(-2)).toHaveText("Yes");
  await expect(row("wren-dev-sample").getByRole("cell").nth(-2)).toHaveText("No");
  await expect(row("wren-dev-sample").getByRole("cell").nth(-1)).toHaveText("Yes");
  await openFileSection(page, "All files");
  const item = page.getByTestId("file-history").getByRole("listitem").filter({ hasText: "usage-agent-mode-and-edits.ndjson" });
  await expect(item).toContainText("usage for 3 users");
  await expect(item).not.toContainText("GitHub's own phase differs");
  await expectNoA11yIssues(page);
});
