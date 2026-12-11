import { expect, test, type Page } from "@playwright/test";
import { openDemo, inviteToExplore } from "./demo";
import { fileRow } from "./your-files";
import { expectNoA11yIssues } from "./a11y";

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
// The same person with one result on Where am I with AI? (`/me`), so the page shows the result, the tips and "Keep your result".
const withResult = {
  schema: "cvh.profile/2", exportedAt: "2026-11-01T10:00:00Z",
  profile: { ...oldProfile.profile, fluency: [oldProfile.profile.fluency], checks: [{ date: "2026-11-01", answers: { af1: 0, af2: 0, af6: 1, eb1: 3, eb4: 1, eb5: 2 } }] },
};
/** "Open your profile file" in Your files on `/me`. */
const openOwn = (page: Page, data: unknown) => fileRow(page, "Your profile file").locator('input[type="file"]').setInputFiles(asFile("profile-samx.json", data));
/** From today's views to `/me` without a reload, so what is loaded stays. */
const toMe = (page: Page) => page.evaluate(() => { location.hash = "#/me"; });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
});

test("a developer opens their own file at team level, ticks a tip, adds a note and sees everything before downloading (ADR-0018, ADR-0022)", async ({ page }) => {
  // The invite opens Where am I with AI? (B5a PR 2).
  await page.goto("/#/?circle=Platform&view=team");
  await expect(page.getByRole("heading", { level: 1, name: "Where am I with AI?" })).toBeVisible();
  await openOwn(page, withResult);
  // No handle saved in this browser: it asks whose file this is before opening it (PR #19 re-review).
  const ask = page.getByRole("alertdialog", { name: "Is this you?" });
  await expect(ask).toContainText("Sam Example, @samx, Developer in Example Team");
  await expectNoA11yIssues(page, '[role="alertdialog"]');
  await ask.getByRole("button", { name: "Yes, it's mine" }).click();

  const tips = page.getByRole("region", { name: /^Your tips/ });
  await expect(tips).toContainText("Tick what you did; it stays in your profile file.");
  // Ticked, the tip moves down to the done rows: one click, as a person would.
  await tips.getByRole("checkbox").first().click();
  await expect(tips.getByRole("checkbox", { checked: true })).toHaveCount(1);

  await page.getByRole("button", { name: "Download profile file" }).click();
  const dialog = page.getByRole("dialog", { name: "What your profile file holds" });
  await expect(dialog).toContainText("Circle Platform, view: Team level.");
  await expect(dialog).toContainText("Tip ticks");
  await dialog.getByLabel("About my usage data").fill("I work on two laptops.");
  await page.mouse.move(0, 0); // axe checks resting colours, not a button left under the pointer
  await expectNoA11yIssues(page, '[role="dialog"]');

  const [download] = await Promise.all([page.waitForEvent("download"), dialog.getByRole("button", { name: "Download", exact: true }).click()]);
  const saved = JSON.parse(await (await download.createReadStream()).toArray().then((c) => Buffer.concat(c).toString("utf8")));
  expect(saved.schema).toBe("cvh.profile/2");
  expect(saved.circle).toEqual({ name: "Platform", visibility: "team", minTeam: 5 });
  expect(saved.profile.notes).toEqual([{ about: "usage", text: "I work on two laptops." }]);
  expect(Object.values(saved.profile.tipMarks)).toEqual(["done"]);
  expect(saved.profile.fluency).toHaveLength(1);
});

test("the invite is taken out of the address once it is read", async ({ page }) => {
  await page.goto("/#/?circle=Platform&view=team&min=1");
  await expect(page).toHaveURL(/#\/me$/);
  await expect(page.getByRole("region", { name: "Who sees your answers" })).toContainText("You're sharing with Platform.");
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
  await expectNoA11yIssues(page, '[role="alertdialog"]');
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
  await expect(page.getByLabel("Invite link")).toHaveValue(/&off=models&cost=0$/);

  await page.reload();

  await openDemo(page);
  await page.getByRole("tab", { name: "Settings" }).click();
  await expect(page.getByRole("switch", { name: /Model choice/ })).not.toBeChecked();
  await expect(page.getByLabel("Circle name")).toHaveValue("Platform");
});

test("a member who refreshes after opening an invite keeps the Circle text", async ({ page }) => {
  await page.goto("/#/?circle=Platform&view=team&min=1&off=models");
  await expect(page).toHaveURL(/#\/me$/);
  await page.reload();
  await expect(page.getByRole("region", { name: "Who sees your answers" })).toContainText("You're sharing with Platform.");
  // Today's views: the landing page names the Circle the browser kept, and its switched-off section.
  await page.goto("/#/explore");
  await expect(page.getByRole("main")).toContainText("This browser is set up for the Circle Platform.");
  await page.getByRole("button", { name: "Open your Circle" }).click();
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
  // The member answers on Where am I with AI?; the profile form has the lead's team.
  await page.getByRole("button", { name: "Answer six questions" }).click();
  for (const g of await page.getByRole("radiogroup").all()) await g.getByRole("radio").nth(2).check();
  await page.getByRole("button", { name: "See my result" }).click();
  await expect(page.getByLabel("Your team")).toHaveValue("Payments");
});

test("at team level, a member's shared profile can't be opened as your own (ADR-0010)", async ({ page }) => {
  await inviteToExplore(page, "circle=Platform&view=team");
  await openDemo(page);
  // The lead loads the member's file in Files & data, as shared.
  await page.getByRole("tab", { name: "Files & data" }).click();
  await page.locator('input[type="file"]').first().setInputFiles(asFile("profile-samx.json", oldProfile));
  await expect(page.getByRole("rowheader", { name: /Sam Example/ })).toBeVisible();
  // Then tries to open the same file as their own profile.
  await toMe(page);
  await openOwn(page, oldProfile);
  await expect(page.getByText("This profile was shared with you by someone else.")).toBeVisible();
  await expect(page.getByText("Your profile is open.")).toHaveCount(0);
});

test("a profile with another handle than this browser's is refused on Where am I with AI?", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:handle", "lea"));
  await page.goto("/#/me");
  await openOwn(page, oldProfile);
  await expect(page.getByText("This profile belongs to samx, not to you (lea).")).toBeVisible();
});

test("a lead whose own profile is in the loaded team pack can still open their own file", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cvh:handle", "SamX"));
  await inviteToExplore(page, "circle=Platform&view=team");
  await openDemo(page);
  await page.getByRole("tab", { name: "Files & data" }).click();
  await page.locator('input[type="file"]').first().setInputFiles(asFile("profile-samx.json", oldProfile));
  await expect(page.getByRole("rowheader", { name: /Sam Example/ })).toBeVisible();
  await toMe(page);
  await openOwn(page, oldProfile);
  await expect(page.getByText(/Your profile is open\./)).toBeVisible();
});

test("without a saved handle, \"No, don't open it\" leaves someone else's profile file closed (PR #19 re-review)", async ({ page }) => {
  await page.goto("/#/me");
  await openOwn(page, withResult);
  await page.getByRole("alertdialog", { name: "Is this you?" }).getByRole("button", { name: "No, don't open it" }).click();
  await expect(page.getByRole("region", { name: /^Your result/ })).toHaveCount(0);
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
  await expectNoA11yIssues(page, '[role="alertdialog"]');
  await ask.getByRole("button", { name: "Keep Rainbow Otters" }).click();
  await expect(page.getByRole("region", { name: "Who sees your answers" })).toContainText("Rainbow Otters");

  await page.goto("about:blank");
  await page.goto("/#/?circle=Team%20Kestrel&view=person");
  await page.getByRole("alertdialog").getByRole("button", { name: "Join Team Kestrel" }).click();
  await expect(page.getByRole("region", { name: "Who sees your answers" })).toContainText("You're sharing with Team Kestrel.");

  // The same Circle again (a new link from the lead) applies without asking.
  await page.goto("about:blank");
  await page.goto("/#/?circle=team%20kestrel&view=team");
  await expect(page).toHaveURL(/#\/me$/);
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
});
