import { expect, test } from "@playwright/test";
import { BOARDS } from "../src/data/boards";

// "On this page" on every board: the button in the header lists the board's sections and moves focus to the one picked.
// The list of boards comes from the app, so a new board is checked too. It comes with the board heading (BoardHeader).

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  await page.setViewportSize({ width: 1280, height: 800 });
});

for (const b of BOARDS) {
  test(`${b.path} has "On this page" in the header with the demo, and a pick moves focus there`, async ({ page }) => {
    await page.goto(`/#${b.path}`);
    await page.getByRole("button", { name: "Try the demo" }).first().click();
    await expect(page.getByRole("button", { name: "Try the demo" })).toHaveCount(0);
    const opener = page.getByRole("banner").getByRole("button", { name: "On this page" });
    await expect(opener).toBeVisible();
    await page.mouse.wheel(0, 2000);
    await expect(opener).toBeInViewport();
    await opener.click();
    const links = page.getByRole("navigation", { name: "On this page" }).getByRole("button");
    expect(await links.count()).toBeGreaterThanOrEqual(3);
    const last = links.last();
    const name = (await last.textContent()) ?? "";
    expect(name, "the last section has a name").not.toBe("");
    await last.click();
    const heading = page.getByRole("heading", { name, exact: true }).first();
    await expect(heading).toBeFocused();
    await expect(heading).toBeInViewport();
  });
}

test("on a very wide screen a board keeps the list open in the right margin", async ({ page }) => {
  await page.setViewportSize({ width: 1800, height: 900 });
  await page.goto("/#/team");
  await page.getByRole("button", { name: "Try the demo" }).first().click();
  await expect(page.getByRole("navigation", { name: "On this page" })).toBeVisible();
  await expect(page.getByRole("button", { name: "On this page" })).toBeHidden();
});
