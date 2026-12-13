import { expect, test } from "@playwright/test";
import { expectNoA11yIssues } from "./a11y";

// A beta tester's whole path (AGENTS.md, consistency): arrive, open the tester guide from the Beta label, try the
// demo on a board the guide links, leave the demo, and come back to the guide. Feedback goes to the repo's issue form.

test("a tester opens the guide from the Beta label, tries a board's demo, and finds the guide again", async ({ page }, testInfo) => {
  await page.goto("/");
  const beta = page.getByRole("link", { name: /^Beta/ });
  await expect(beta).toBeVisible();
  await beta.click();
  await expect(page.getByRole("heading", { level: 1, name: "Testing the beta" })).toBeVisible();
  for (const step of ["1. Try the demo first", "2. Then your own files", "3. Compare with the old version", "4. Send feedback"]) {
    await expect(page.getByRole("heading", { name: step })).toBeVisible();
  }
  // The guide says which files each board takes, with the boards' own titles.
  const files = page.getByRole("region", { name: "2. Then your own files" });
  for (const board of ["Where am I with AI?", "How is my team doing?", "Is AI paying off?", "How is AI helping my project?"]) {
    await expect(files.getByRole("link", { name: board })).toBeVisible();
  }
  await expect(page.getByText(/they share what it keeps: your handle and your preferences/)).toBeVisible();
  await expect(page.getByRole("region", { name: "4. Send feedback" }).getByRole("link", { name: /Send feedback on GitHub/ }))
    .toHaveAttribute("href", /\/issues\/new\?template=feedback\.yml&labels=feedback&version=\d+\.\d+\.\d+$/);
  await expectNoA11yIssues(page);
  await testInfo.attach("1-guide.png", { body: await page.screenshot({ fullPage: true }), contentType: "image/png" });

  // Act: open a board from the guide and try its demo, as step 1 says.
  await files.getByRole("link", { name: "How is my team doing?" }).click();
  await page.getByRole("button", { name: "Try the demo" }).first().click();
  await expect(page.getByRole("region", { name: "Demo" })).toBeVisible();
  await page.getByRole("button", { name: "Leave the demo" }).click();
  await expect(page.getByRole("region", { name: "Demo" })).toHaveCount(0);

  // Come back: the label is on every page and opens the same guide.
  await page.getByRole("link", { name: /^Beta/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Testing the beta" })).toBeVisible();
});
