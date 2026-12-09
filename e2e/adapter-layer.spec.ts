import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// A0a: the usage export goes through the adapter. The file list says where GitHub's phase differs, the first load
// sets a team's baseline, the team pack keeps it with the Circle's secret, and the long-export note names the oldest file.
const DIR = "test-data/adapter-layer";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
});

test("a usage export: phase differences, fields not read, a baseline, and both kept in the team pack", async ({ page }) => {
  await page.goto("/#/explore");
  const input = page.locator('input[type="file"]').first();
  await input.setInputFiles(`${DIR}/team-pack-osprey-profiles.json`);
  await expect(page.getByRole("heading", { name: /^Profiles/ })).toContainText("(5)");
  await input.setInputFiles(`${DIR}/usage-osprey-november.ndjson`);
  await expect(page.getByRole("status").filter({ hasText: "a baseline for Osprey" }).first()).toBeAttached();

  const item = page.getByTestId("file-history").getByRole("listitem").filter({ hasText: "usage-osprey-november.ndjson" });
  await expect(item).toContainText("usage for 5 users");
  await expect(item).toContainText("GitHub's own phase differs from this hub's for 1 person (GitHub phases, May 2026)");
  await expect(item).toContainText("fields this hub doesn't read yet: used_copilot_spaces");
  await expect(item).not.toContainText("reed-dev-sample");

  const { violations } = await new AxeBuilder({ page }).include('[data-testid="file-history"]').withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.filter((v) => v.impact !== "minor").map((v) => v.id)).toEqual([]);

  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save team pack" }).click()]);
  const pack = JSON.parse(await (await download.createReadStream()).toArray().then((b) => Buffer.concat(b).toString("utf8"))) as {
    scopes: { name: string; baseline?: { values: Record<string, number | null> } }[]; secret: string; activity: unknown[]; metrics: Record<string, unknown>[];
  };
  expect(pack.scopes.find((s) => s.name === "Osprey")?.baseline?.values).toMatchObject({ people: 5, phase_median: 2, phase_1: 2, phase_2: 1, phase_3: 1, phase_4: 1 });
  expect(pack.secret).toMatch(/^[0-9a-f]{64}$/);
  expect(pack.activity.length).toBe(45);
  expect(pack.metrics.every((m) => !("file" in m))).toBe(true);
  // The secret is never kept by the browser (ADR-0022).
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(pack.secret);
});

test("the long-export note names the oldest export", async ({ page }) => {
  await page.goto("/#/explore");
  const input = page.locator('input[type="file"]').first();
  await input.setInputFiles(`${DIR}/team-pack-osprey-profiles.json`);
  await expect(page.getByRole("heading", { name: /^Profiles/ })).toContainText("(5)");
  await input.setInputFiles(`${DIR}/usage-osprey-october.ndjson`);
  await expect(page.getByTestId("file-history").getByRole("listitem")).toHaveCount(2);
  await input.setInputFiles(`${DIR}/usage-osprey-november.ndjson`);
  await expect(page.getByTestId("file-history").getByRole("listitem")).toHaveCount(3);
  await page.getByRole("tab", { name: "Investment" }).click();
  const note = page.getByTestId("period-note");
  await expect(note).toContainText("57 days (2026-10-03 to 2026-11-28)");
  await expect(page.getByTestId("oldest-export")).toHaveText("usage-osprey-october.ndjson");
  await expect(note).toContainText("(2026-10-03 to 2026-10-27)");
});

test("a slice from Split metrics goes through the adapter too: the team gets its baseline", async ({ page }) => {
  await page.goto("/#/explore");
  await page.locator('input[type="file"]').first().setInputFiles(`${DIR}/team-pack-osprey-profiles.json`);
  await expect(page.getByRole("heading", { name: /^Profiles/ })).toContainText("(5)");
  await page.getByRole("tab", { name: "Split metrics" }).click();
  await page.locator('input[type="file"]').first().setInputFiles(`${DIR}/usage-osprey-november.ndjson`);
  await page.getByRole("button", { name: "Use handles from responses" }).click();
  await page.getByRole("button", { name: "Load slice into this board" }).click();
  await expect(page.getByRole("status").filter({ hasText: "a baseline for Osprey" }).first()).toBeAttached();
  await page.getByRole("tab", { name: "Files & data" }).click();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save team pack" }).click()]);
  const pack = JSON.parse(await (await download.createReadStream()).toArray().then((b) => Buffer.concat(b).toString("utf8"))) as {
    scopes: { name: string; baseline?: { values: Record<string, number | null> } }[]; activity: unknown[];
  };
  expect(pack.scopes.find((s) => s.name === "Osprey")?.baseline?.values).toMatchObject({ people: 5, phase_median: 2 });
  expect(pack.activity.length).toBe(45);
});
