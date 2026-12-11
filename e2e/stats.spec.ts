import { expect, test, type Page } from "@playwright/test";
import { expectNoA11yIssues } from "./a11y";

// GoatCounter on the public build (ADR-0024): fixed page names and named events only. An invite in the address
// (`#/?circle=…&team=…`) names a Circle and a team, so no part of it may ever be sent.
const PUBLIC = "http://localhost:4174";
const TABS: [string, string][] = [
  ["Team board", "/team-board"], ["Investment", "/investment"],
  ["Split metrics", "/split-metrics"], ["Settings", "/settings"], ["Files & data", "/files-and-data"],
];

/** The invite opens `/me` (B5a PR 2); then today's views, through the landing page's "Open your Circle". */
async function toExplore(page: Page) {
  await expect(page.getByRole("heading", { level: 1, name: "Where am I with AI?" })).toBeVisible();
  await page.evaluate(() => { location.hash = "#/explore"; });
  await page.getByRole("button", { name: "Open your Circle" }).click();
}

/** Every request that leaves the page's own server. GoatCounter is answered here and never reached. */
async function outside(page: Page, own: string) {
  const urls: string[] = [];
  await page.route("https://*.goatcounter.com/**", (route) => route.fulfill({ status: 204, body: "" }));
  page.on("request", (r) => { if (!r.url().startsWith(own) && !r.url().startsWith("data:")) urls.push(r.url()); });
  await page.addInitScript(() => localStorage.setItem("cvh:leader-check-seen", "1"));
  return urls;
}

test("the public build never sends the invite, a Circle or a team name to GoatCounter", async ({ page }) => {
  const sent = await outside(page, PUBLIC);
  await page.goto(`${PUBLIC}/#/?circle=Secret%20Circle&team=Blue%20Squad&view=person`);
  await toExplore(page);
  for (const [name] of TABS) {
    await page.getByRole("tab", { name }).click();
    await expect(page.getByRole("tabpanel")).toBeVisible();
  }
  await expect.poll(() => sent.length).toBeGreaterThanOrEqual(TABS.length + 1);

  for (const url of sent) {
    expect(url).not.toMatch(/secret|blue|squad|circle=|team=|view=|%23|#|localhost/i);
    const u = new URL(url);
    expect(u.origin).toBe("https://e2e-stats.goatcounter.com");
    expect(u.pathname).toBe("/count");
  }
  const pages = sent.map((s) => new URL(s).searchParams).filter((q) => q.get("e") === "false").map((q) => q.get("p"));
  // The invite opens /me, then the landing page of today's views, then each tab: fixed names only.
  expect(new Set(pages)).toEqual(new Set(["/board-me", "/start", ...TABS.map(([, p]) => p)]));
  const events = sent.map((s) => new URL(s).searchParams).filter((q) => q.get("e") === "true").map((q) => q.get("p"));
  expect(events).toEqual(["invite-opened"]);
});

test("the public build says openly what it counts, and its CSP allows only its own GoatCounter site", async ({ page }) => {
  await outside(page, PUBLIC);
  await page.goto(`${PUBLIC}/#/explore`);
  const note = page.getByRole("contentinfo");
  await expect(note).toContainText("counts page views and a few named actions");
  await expect(note).toContainText("never sends names, handles, Circle or team names");
  await expectNoA11yIssues(page, "footer");
  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
  expect(csp).toContain("connect-src 'self' https://e2e-stats.goatcounter.com;");
  expect(csp).toContain("script-src 'self';");
});

test("the default (self-hosted) build sends nothing outside its own server", async ({ page, baseURL }) => {
  const sent = await outside(page, baseURL!);
  await page.goto("/#/?circle=Secret%20Circle&team=Blue%20Squad&view=person");
  await toExplore(page);
  for (const [name] of TABS) {
    await page.getByRole("tab", { name }).click();
    await expect(page.getByRole("tabpanel")).toBeVisible();
  }
  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
  expect(csp).toContain("connect-src 'self';");
  await expect(page.getByRole("contentinfo")).not.toContainText("counts page views");
  expect(sent).toEqual([]);
});

test("the landing page and the demo send only their fixed names to GoatCounter", async ({ page }) => {
  const sent = await outside(page, PUBLIC);
  await page.goto(`${PUBLIC}/#/explore`);
  await page.getByRole("button", { name: "Try the demo" }).click();
  await expect(page.getByRole("region", { name: "Demo" })).toBeVisible();
  await expect.poll(() => sent.length).toBeGreaterThanOrEqual(3);
  const names = sent.map((s) => new URL(s).searchParams).map((q) => `${q.get("e")}:${q.get("p")}`);
  expect(names).toEqual(expect.arrayContaining(["false:/start", "true:demo-opened", "false:/team-board"]));
  for (const url of sent) expect(new URL(url).origin).toBe("https://e2e-stats.goatcounter.com");
});

test("What's new and its feedback button send only their fixed names to GoatCounter", async ({ page }) => {
  const sent = await outside(page, PUBLIC);
  await page.goto(`${PUBLIC}/#/whats-new`);
  await expect(page.getByRole("heading", { level: 1, name: "What's new" })).toBeVisible();
  // The click is counted, but GitHub's form is not opened from the test.
  const feedback = page.getByRole("link", { name: /Send feedback on GitHub/ });
  await feedback.evaluate((a) => a.addEventListener("click", (e) => e.preventDefault()));
  await feedback.click();
  await expect.poll(() => sent.length).toBeGreaterThanOrEqual(2);
  const names = sent.filter((s) => s.includes("goatcounter")).map((s) => new URL(s).searchParams).map((q) => `${q.get("e")}:${q.get("p")}`);
  expect(names).toEqual(["false:/whats-new", "true:feedback-opened"]);
});
