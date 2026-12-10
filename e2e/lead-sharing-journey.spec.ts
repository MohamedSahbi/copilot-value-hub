import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Download, type Page } from "@playwright/test";
import { openDemo } from "./demo";

// Step B3b: what leaves the Circle (ADR-0040, ADR-0045, decisions 205 and 206). Test data: test-data/sharing-rules/.
// The whole path (AGENTS.md, Consistency): a lead arrives with the pack they keep, checks the project, saves a copy to
// send on and a CSV, and the department lead who gets the copy loads it. A member opening the invite is told about cost.

async function noSeriousIssues(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const serious = violations.filter((v) => v.impact === "moderate" || v.impact === "serious" || v.impact === "critical");
  expect(serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
}

const text = async (d: Download) => Buffer.concat(await (await d.createReadStream()).toArray()).toString("utf8");
const DIR = "test-data/sharing-rules";
const HANDLES = ["pine-dev-sample", "moss-dev-sample", "fern-dev-sample", "reed-dev-sample", "sage-lead-sample"];

test("a lead saves a copy to send on with codes only, and the department lead loads it", async ({ page, browser }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));

  // Arrive: load the pack the lead keeps, the usage export and the delivery file.
  await page.goto("/#/explore");
  await page.locator('input[type="file"]').first().setInputFiles([
    `${DIR}/team-pack-harbour-kept.json`, `${DIR}/delivery-osprey-by-repo-8-weeks.csv`,
    "test-data/team-board/usage-osprey-september.ndjson", "test-data/team-board/usage-osprey-october-november.ndjson",
  ]);
  await expect(page.getByRole("heading", { name: /^Profiles/ })).toContainText("(5)");

  // The project's code is in Azure Repos: merged PRs per person come from the delivery file, credits also in money.
  await page.getByRole("link", { name: "Project", exact: true }).click();
  await expect(page.getByTestId("throughput")).toContainText("2 merged pull requests per person a week");
  const hero = page.getByTestId("tile-throughput");
  await expect(hero).toContainText("40 merged in the 4 weeks, 5 people on the roster used Copilot. Up from 1.2 a week at the start.");
  await expect(page.getByTestId("credits-money")).toHaveText("4 EUR in money, at 0.04 EUR a credit.");
  // An agent's share needs GitHub's report, which has nothing for Azure Repos: no empty tile.
  await expect(page.getByTestId("tile-agent-share")).toHaveCount(0);
  await noSeriousIssues(page);
  await page.screenshot({ path: "test-results/sharing-1-project.png", fullPage: true });

  // Save: one dialog, two choices (decision 205).
  await page.goto("/#/explore");
  await page.getByRole("tab", { name: "Files & data" }).click();
  await page.getByRole("button", { name: "Save team pack" }).click();
  const dialog = page.getByRole("dialog", { name: "Save team pack" });
  await expect(dialog.getByRole("heading", { name: "For you to keep" })).toBeVisible();
  await expect(dialog.getByRole("heading", { name: "To send on" })).toBeVisible();
  await expect(dialog).toContainText("Names, handles, work emails and the Circle's secret");
  await noSeriousIssues(page);
  await page.screenshot({ path: "test-results/sharing-2-dialog.png" });
  const [sentFile] = await Promise.all([page.waitForEvent("download"), dialog.getByRole("button", { name: "Save copy to send on" }).click()]);
  expect(sentFile.suggestedFilename()).toMatch(/^team-pack-to-send-on-harbour-/);
  const sent = await text(sentFile);
  // AT-11: no login, email, name, typed text, roster, story or secret (decision 206 keeps picked answers).
  for (const leak of [...HANDLES, "@example.com", "Pine Avery", "release notes in ten minutes", "Reviews of agent pull requests", "on leave", "Release notes written by an agent", "5a5a5a"]) expect(sent).not.toContain(leak);
  const pack = JSON.parse(sent) as { profiles: { handle: string; answers: Record<string, unknown> }[]; delivery?: unknown[]; costs?: unknown; scopes?: { kind: string; members: string[] }[] };
  expect(pack.profiles).toHaveLength(5);
  for (const p of pack.profiles) expect(p.handle).toMatch(/^[0-9a-f]{16}$/);
  expect(pack.profiles[0].answers).toHaveProperty("d1");
  expect(pack.delivery).toHaveLength(16);
  expect(pack.scopes?.find((s) => s.kind === "project")?.members).toEqual([]);
  // "Costs per team" is on in this Circle, so costs travel; the pack kept says so too.
  expect(pack.costs).toBeTruthy();

  const [keptFile] = await Promise.all([page.waitForEvent("download"), (async () => {
    await page.getByRole("button", { name: "Save team pack" }).click();
    await dialog.getByRole("button", { name: "Save pack to keep" }).click();
  })()]);
  const kept = await text(keptFile);
  expect(kept).toContain("pine-dev-sample");
  expect(kept).toContain("5a5a5a");

  const [csvFile] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export CSV" }).click()]);
  const csv = await text(csvFile);
  expect(csv.split(/\r?\n/)[0]).toMatch(/^code,/);
  for (const leak of [...HANDLES, "Pine Avery", "release notes in ten minutes"]) expect(csv).not.toContain(leak);
  expect(errors).toEqual([]);

  // Come back as the department lead: a fresh browser loads the copy. It reads as a team pack, team level, no lead.
  const other = await browser.newPage();
  await other.goto("/#/explore");
  await other.locator('input[type="file"]').first().setInputFiles({ name: "team-pack-to-send-on.json", mimeType: "application/json", buffer: Buffer.from(sent) });
  await expect(other.getByRole("heading", { name: /^Profiles/ })).toContainText("(5)");
  for (const h of HANDLES) await expect(other.getByText(h)).toHaveCount(0);
  await other.getByRole("link", { name: "Value", exact: true }).click();
  await expect(other.getByRole("heading", { level: 1 })).toHaveText("Is AI paying off?");
  await other.screenshot({ path: "test-results/sharing-3-department.png", fullPage: true });
  await other.close();
});

test("a member opening the invite of a lead who sees cost is told so before answering", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  await page.goto("/#/?circle=Harbour&view=team&min=5&cost=1");
  await openDemo(page);
  await expect(page.getByRole("tab", { name: "Self-assessment" })).toHaveAttribute("aria-selected", "true");
  const who = page.getByRole("region", { name: "Who sees your answers" });
  await expect(who).toContainText("Your lead can see cost for this team");
  await expect(who).toContainText("never per person");
});
