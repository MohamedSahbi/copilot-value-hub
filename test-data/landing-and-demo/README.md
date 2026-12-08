# Landing page and demo

**What it checks:** the app opens empty on a landing page; the demo fills it with invented teams, a sample profile, one month of invented usage and costs, and can be left again; exports during the demo hold only your own data; files picked or dropped on the landing page load straight into Files & data. All files are synthetic: invented handles, names and teams (ADR-0025). Run `npm run dev` and open the app in a private window (or choose "Forget me on this device" first).

| File | What it is |
| --- | --- |
| `profile-kite-dev-sample.json`, `profile-wren-dev-sample.json`, `profile-lark-lead-sample.json` | Three profile files for Team Heron (two developers and a tech lead) |
| `usage-team-heron.ndjson` | A two-day usage export for the same three handles |
| `sample-profiles-only.json` | A team pack with only the demo's 20 people: no usage, no costs, no settings. Shows what Investment says when those are missing |

## 1. Empty start

1. Open the app. You see "What is GitHub Copilot worth to you and your team?", with **Assess yourself**, **Set up a Circle**, a drop area **Load your team's files**, and **Try the demo**. No teams, no names, no tabs.
2. The "Before you read this board" guide does not open here.

## 2. The demo

1. Click **Try the demo**. The Team board opens with the invented teams (Customer Portal, Fleet Insights, Tools Connectivity, Cloud Automation, Data Platform), and a **Demo** bar says the people are invented.
2. Click **Open the sample profile** in the bar. Profile & tips shows Lucie Veselá's profile with tips, even at team level (the sample stands in for your own profile).
3. **Investment**: the currency label is EUR, the cost inputs start folded under "Costs per team, this month", and the value chain shows paid vs active seats (Customer Portal: 5 of 6 active, 1 idle), AI credits vs lines added, and an Estimated return on investment range. Tools Connectivity (3 people) and Data Platform (2) are under 5, so the value chain leaves them out and the board combines them (see `../small-teams/`).
4. Click **Leave the demo**. The landing page comes back.

## 2b. Exports during the demo

1. **Try the demo**, then **Files & data**: **Save team pack** and **Export CSV** are greyed out, and a note says the demo's people, usage and costs are left out of exports.
2. Load the three `profile-*.json` files. On **Investment**, open "Costs per team, this month" and type 3 paid seats for Team Heron.
3. **Save team pack**: the file holds the three Team Heron profiles and Team Heron's costs only, with no usage rows.
4. **Leave the demo**: Team Heron and its 3 paid seats stay; the sample teams and their costs are gone.
5. **Export CSV** holds the three Team Heron rows only.
6. A demo team whose costs you change (for example Customer Portal's paid seats) counts as yours from then on, with its other invented numbers: it goes into the team pack and stays after leaving. The note on Files & data says so.
7. Reload, **Try the demo**, and load `../numbers-and-privacy/team-pack-costs-only-usd.json`. No currency question appears (the demo's EUR is not yours): the label becomes USD. On **Investment**, the demo teams' invented EUR costs are left out while the label says USD, and a note says so; set the label back to EUR, or leave the demo, and they come back or go.

## 2c. Profiles only

1. On the landing page, **Choose files** › `sample-profiles-only.json`. The board shows the sample teams (with the Demo bar, as they are the demo's people), but Investment asks for the usage export and typed costs.

## 3. Load files from the landing page

1. On the landing page, click **Choose files** (or drag them onto the dashed area) and pick all four files in this folder.
2. Files & data opens and says "Loaded 3 profiles, usage metrics for 3 users". The Team board shows Team Heron only; no Demo bar.
3. Reload: the page is empty again (data stays in the tab only, ADR-0022).

## 4. Start from a choice

1. On the landing page, click **Start the self-assessment**: the Self-assessment tab opens, empty.
2. Reload, click **Set up your Circle**: Settings opens, with "Your Circle". After you name the Circle and reload, the landing page says "This browser is set up for the Circle …" and the button reads **Open your Circle**.
3. An invite link (`#/?circle=…`) skips the landing page and opens the Self-assessment, as before.
