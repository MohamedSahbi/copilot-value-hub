# Landing page and demo

**What it checks:** the app opens empty on a landing page; the demo fills it with invented teams and a sample profile and can be left again; files picked or dropped on the landing page load straight into Files & data. All files are synthetic: invented handles, names and teams (ADR-0025). Run `npm run dev` and open the app in a private window (or choose "Forget me on this device" first).

| File | What it is |
| --- | --- |
| `profile-kite-dev-sample.json`, `profile-wren-dev-sample.json`, `profile-lark-lead-sample.json` | Three profile files for Team Heron (two developers and a tech lead) |
| `usage-team-heron.ndjson` | A two-day usage export for the same three handles |

## 1. Empty start

1. Open the app. You see "What is GitHub Copilot worth to you and your team?", with **Assess yourself**, **Set up a Circle**, a drop area **Load your team's files**, and **Try the demo**. No teams, no names, no tabs.
2. The "Before you read this board" guide does not open here.

## 2. The demo

1. Click **Try the demo**. The Team board opens with the invented teams (Customer Portal, Fleet Insights, Tools Connectivity, Cloud Automation, Data Platform), and a **Demo** bar says the people are invented.
2. Click **Open the sample profile** in the bar. Profile & tips shows Lucie Veselá's profile with tips, even at team level (the sample stands in for your own profile).
3. Click **Leave the demo**. The landing page comes back.

## 3. Load files from the landing page

1. On the landing page, click **Choose files** (or drag them onto the dashed area) and pick all four files in this folder.
2. Files & data opens and says "Loaded 3 profiles, usage metrics for 3 users". The Team board shows Team Heron only; no Demo bar.
3. Reload: the page is empty again (data stays in the tab only, ADR-0022).

## 4. Start from a choice

1. On the landing page, click **Start the self-assessment**: the Self-assessment tab opens, empty.
2. Reload, click **Set up your Circle**: Settings opens, with "Your Circle". After you name the Circle and reload, the landing page says "This browser is set up for the Circle …" and the button reads **Open your Circle**.
3. An invite link (`#/?circle=…`) skips the landing page and opens the Self-assessment, as before.
