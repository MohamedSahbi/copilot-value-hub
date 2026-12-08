import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { openDemo } from "./demo";

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
async function noSeriousIssues(page: Page, selector?: string) {
  // Colours are checked at rest: wait for a dialog's fade-in (and the page's) to finish first.
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
  const builder = new AxeBuilder({ page }).withTags(WCAG);
  const { violations } = await (selector ? builder.include(selector) : builder).analyze();
  expect(violations.filter((v) => v.impact === "moderate" || v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
}

// A synthetic version 1 profile file, as people saved them before step 3b.
const oldProfile = {
  schema: "cvh.profile/1",
  exportedAt: "2026-11-01T10:00:00Z",
  profile: {
    id: "r-synthetic-1", submittedAt: "2026-11-01T10:00:00Z", name: "Sam Example", handle: "samx",
    role: "Developer", department: "Example Dept", team: "Example Team", seniority: "Senior", environment: "VS Code",
    answers: { u1: "daily", goals: ["agent"], ptime: "1h" },
    fluency: { fileName: "fluency.json", importedAt: "2026-11-01T10:00:00Z", format: "cli-fluency", categories: [{ qid: "f1", name: "Prompt Engineering", stage: 2, evidence: [], tips: [] }] },
  },
};
const asFile = (name: string, data: unknown) => ({ name, mimeType: "application/json", buffer: Buffer.from(JSON.stringify(data)) });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
});

test("a developer opens their own file at team level, ticks a tip, adds a note and sees everything before downloading (ADR-0018, ADR-0022)", async ({ page }) => {
  await page.goto("about:blank");
  await page.goto("/#/?circle=Platform&view=team");
  await openDemo(page);
  await page.getByRole("tab", { name: "Profile & tips" }).click();
  await page.locator('input[type="file"]').setInputFiles(asFile("profile-samx.json", oldProfile));
  // No handle saved in this browser: it asks whose file this is before opening it (PR #19 re-review).
  const ask = page.getByRole("alertdialog", { name: "Is this you?" });
  await expect(ask).toContainText("Sam Example, @samx, Developer in Example Team");
  await noSeriousIssues(page, '[role="alertdialog"]');
  await ask.getByRole("button", { name: "Yes, it's mine" }).click();
  await expect(page.getByRole("heading", { name: "Sam Example" })).toBeVisible();

  const plan = page.getByRole("region", { name: "Your growth plan" });
  await expect(plan).toContainText("Your ticks are kept in your profile file");
  await plan.getByRole("button", { name: "Done" }).first().click();

  await page.getByRole("button", { name: "Download profile file" }).click();
  const dialog = page.getByRole("dialog", { name: "What your profile file holds" });
  await expect(dialog).toContainText("Circle Platform, view: Team level.");
  await expect(dialog).toContainText("Tip ticks");
  await dialog.getByLabel("About my usage data").fill("I work on two laptops.");
  await page.mouse.move(0, 0); // axe checks resting colours, not a button left under the pointer
  await noSeriousIssues(page, '[role="dialog"]');

  const [download] = await Promise.all([page.waitForEvent("download"), dialog.getByRole("button", { name: "Download", exact: true }).click()]);
  const saved = JSON.parse(await (await download.createReadStream()).toArray().then((c) => Buffer.concat(c).toString("utf8")));
  expect(saved.schema).toBe("cvh.profile/2");
  expect(saved.circle).toEqual({ name: "Platform", visibility: "team", minTeam: 5 });
  expect(saved.profile.notes).toEqual([{ about: "usage", text: "I work on two laptops." }]);
  expect(Object.values(saved.profile.tipMarks)).toEqual(["done"]);
  expect(saved.profile.fluency).toHaveLength(1);
  await expect(page.getByText("Context note from Sam Example:")).toHaveCount(0); // no usage data loaded, so no usage box
});

test("the invite is taken out of the address once it is read", async ({ page }) => {
  await page.goto("about:blank");
  await page.goto("/#/?circle=Platform&view=team&min=1");
  await openDemo(page);
  await expect(page.getByRole("region", { name: "Who sees your answers" })).toContainText("You're sharing with Platform.");
  await expect(page).toHaveURL(/#\/explore$/);
  await expect(page.getByText("Circle: Platform")).toBeVisible();
});

test("switching the view after people shared their profiles asks first (ADR-0010)", async ({ page }) => {
  await page.goto("/#/explore");
  await openDemo(page);
  await page.getByRole("tab", { name: "Files & data" }).click();
  await page.locator('input[type="file"]').setInputFiles(asFile("profile-samx.json", { ...oldProfile, schema: "cvh.profile/2", circle: { name: "Platform", visibility: "team", minTeam: 5 } }));
  // This page has no Circle yet, so it offers the file's one; keep the page as it is.
  await page.getByRole("alertdialog", { name: 'Use the Circle "Platform"?' }).getByRole("button", { name: "Not now" }).click();
  await expect(page.getByText("Loaded 1 profiles").first()).toBeVisible();

  await page.getByRole("tab", { name: "Settings" }).click();
  await page.getByRole("radio", { name: /Each person/ }).click();
  const confirm = page.getByRole("alertdialog", { name: "Switch to each person?" });
  await expect(confirm).toContainText("1 person shared their profile expecting team level");
  await confirm.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("radio", { name: /Team level/ })).toBeChecked();

  await page.getByRole("radio", { name: /Each person/ }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Switch" }).click();
  await expect(page.getByRole("radio", { name: /Each person/ })).toBeChecked();

  // Files & data flags the profile that was shared expecting team level.
  await page.getByRole("tab", { name: "Files & data" }).click();
  await expect(page.getByText("Team level, not each person")).toBeVisible();
});

test("a team pack that would change the view asks first, and Keep leaves it as it is (ADR-0010)", async ({ page }) => {
  await page.goto("/#/explore");
  await openDemo(page);
  await page.getByRole("tab", { name: "Files & data" }).click();
  const pack = { schema: "cvh.teampack/2", settings: { circleName: "Platform", visibility: "person" }, profiles: [oldProfile.profile], metrics: [] };
  await page.locator('input[type="file"]').setInputFiles(asFile("team-pack.json", pack));
  const confirm = page.getByRole("alertdialog", { name: "This team pack is set to each person. Use it?" });
  await expect(confirm).toBeVisible();
  await confirm.getByRole("button", { name: "Keep team level" }).click();
  await page.getByRole("tab", { name: "Settings" }).click();
  await expect(page.getByRole("radio", { name: /Team level/ })).toBeChecked();
});

test("forget me clears what this browser keeps and everything loaded (ADR-0022)", async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.getItem("seeded")) { localStorage.setItem("cvh:handle", "samx"); sessionStorage.setItem("seeded", "1"); } });
  await page.goto("/#/explore");
  await openDemo(page);
  await page.getByRole("tab", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Forget me on this device" }).click();
  const confirm = page.getByRole("alertdialog", { name: "Forget me on this device?" });
  await noSeriousIssues(page, '[role="alertdialog"]');
  await confirm.getByRole("button", { name: "Forget me" }).click();
  await page.waitForLoadState("load");
  // Nothing is left, so the page starts again from the landing page.
  await expect(page.getByRole("button", { name: "Try the demo" })).toBeVisible();
  const kept = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("cvh:") && k !== "cvh:leader-check-seen"));
  expect(kept).toEqual([]);
});

test("settings are remembered after a refresh, and the invite carries switched-off sections (decision 54, ADR-0015)", async ({ page }) => {
  await page.goto("/#/explore");
  await openDemo(page);
  await page.getByRole("tab", { name: "Settings" }).click();
  await page.getByRole("switch", { name: /Model choice/ }).click();
  await page.getByLabel("Circle name").fill("Platform");
  await page.getByLabel("Circle name").blur();
  await expect(page.getByLabel("Invite link")).toHaveValue(/&off=models$/);

  await page.reload();

  await openDemo(page);
  await page.getByRole("tab", { name: "Settings" }).click();
  await expect(page.getByRole("switch", { name: /Model choice/ })).not.toBeChecked();
  await expect(page.getByLabel("Circle name")).toHaveValue("Platform");
});

test("a member who refreshes after opening an invite keeps the Circle text", async ({ page }) => {
  await page.goto("about:blank");
  await page.goto("/#/?circle=Platform&view=team&min=1&off=models");
  await openDemo(page);
  await expect(page).toHaveURL(/#\/explore$/);
  await page.reload();
  // The invite is gone from the address, so the landing page shows, with the Circle the browser kept.
  await expect(page.getByRole("main")).toContainText("This browser is set up for the Circle Platform.");
  await page.getByRole("button", { name: "Start the self-assessment" }).click();
  await expect(page.getByRole("region", { name: "Who sees your answers" })).toContainText("You're sharing with Platform.");
  await page.getByRole("tab", { name: "Settings" }).click();
  await expect(page.getByRole("switch", { name: /Model choice/ })).not.toBeChecked();
});

test("the lead's team name travels in the invite and is filled in for members", async ({ page }) => {
  await page.goto("/#/explore");
  await openDemo(page);
  await page.getByRole("tab", { name: "Settings" }).click();
  await page.getByLabel("Circle name").fill("Platform");
  await page.getByLabel("Circle name").blur();
  await page.getByLabel("Your team").fill("Payments");
  await page.getByLabel("Your team").blur();
  const link = await page.getByLabel("Invite link").inputValue();
  expect(link).toContain("team=Payments");

  await page.goto("about:blank");
  await page.goto(link.replace(/^https?:\/\/[^/]+/, ""));
  await openDemo(page);
  await expect(page.getByLabel("Team *")).toHaveValue("Payments");
});

test("at team level, a member's shared profile can't be opened as your own (ADR-0010)", async ({ page }) => {
  await page.goto("about:blank");
  await page.goto("/#/?circle=Platform&view=team");
  await openDemo(page);
  // The lead loads the member's file in Files & data, as shared.
  await page.getByRole("tab", { name: "Files & data" }).click();
  await page.locator('input[type="file"]').first().setInputFiles(asFile("profile-samx.json", oldProfile));
  await expect(page.getByRole("rowheader", { name: /Sam Example/ })).toBeVisible();
  // Then tries to open the same file as their own profile.
  await page.getByRole("tab", { name: "Profile & tips" }).click();
  await page.locator('input[type="file"]').setInputFiles(asFile("profile-samx.json", oldProfile));
  await expect(page.getByText("This profile was shared with you by someone else.")).toBeVisible();
  await expect(page.getByText("No profile of yours yet")).toBeVisible();
});

test("a profile with another handle than this browser's is refused on Profile & tips", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:handle", "lea"));
  await page.goto("/#/?circle=Platform&view=team");
  await openDemo(page);
  await page.getByRole("tab", { name: "Profile & tips" }).click();
  await page.locator('input[type="file"]').setInputFiles(asFile("profile-samx.json", oldProfile));
  await expect(page.getByText("This profile belongs to samx, not to you (lea).")).toBeVisible();
});

test("a lead whose own profile is in the loaded team pack can still open their own file", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:handle", "SamX"));
  await page.goto("/#/?circle=Platform&view=team");
  await openDemo(page);
  await page.getByRole("tab", { name: "Files & data" }).click();
  await page.locator('input[type="file"]').first().setInputFiles(asFile("profile-samx.json", oldProfile));
  await expect(page.getByRole("rowheader", { name: /Sam Example/ })).toBeVisible();
  await page.getByRole("tab", { name: "Profile & tips" }).click();
  await page.locator('input[type="file"]').setInputFiles(asFile("profile-samx.json", oldProfile));
  await expect(page.getByRole("heading", { name: "Sam Example" })).toBeVisible();
});

test("without a saved handle, \"No, don't open it\" leaves someone else's profile file closed (PR #19 re-review)", async ({ page }) => {
  await page.goto("/#/explore");
  await openDemo(page);
  await page.getByRole("tab", { name: "Profile & tips" }).click();
  await page.locator('input[type="file"]').setInputFiles(asFile("profile-samx.json", oldProfile));
  await page.getByRole("alertdialog", { name: "Is this you?" }).getByRole("button", { name: "No, don't open it" }).click();
  await expect(page.getByRole("heading", { name: "Sam Example" })).toHaveCount(0);
});

test("an invite to another Circle asks before it replaces this browser's Circle (PR #19 review)", async ({ page }) => {
  // This browser already belongs to the Circle "Rainbow Otters".
  await page.goto("/#/explore");
  await openDemo(page);
  await page.getByRole("tab", { name: "Settings" }).click();
  await page.getByLabel("Circle name").fill("Rainbow Otters");
  await page.getByLabel("Circle name").blur();

  await page.goto("about:blank");
  await page.goto("/#/?circle=Team%20Kestrel&view=person");
  const ask = page.getByRole("alertdialog", { name: 'Join the Circle "Team Kestrel"?' });
  await expect(ask).toContainText('This browser is set up for the Circle "Rainbow Otters"');
  await noSeriousIssues(page, '[role="alertdialog"]');
  await ask.getByRole("button", { name: "Keep Rainbow Otters" }).click();
  await page.getByRole("tab", { name: "Settings" }).click();
  await expect(page.getByLabel("Circle name")).toHaveValue("Rainbow Otters");

  await page.goto("about:blank");
  await page.goto("/#/?circle=Team%20Kestrel&view=person");
  await page.getByRole("alertdialog").getByRole("button", { name: "Join Team Kestrel" }).click();
  await expect(page.getByRole("region", { name: "Who sees your answers" })).toContainText("You're sharing with Team Kestrel.");

  // The same Circle again (a new link from the lead) applies without asking.
  await page.goto("about:blank");
  await page.goto("/#/?circle=team%20kestrel&view=team");
  await expect(page.getByRole("tab", { name: "Self-assessment" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
});
