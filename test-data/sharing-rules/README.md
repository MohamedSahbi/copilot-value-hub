# Sharing rules (what leaves the Circle)

**What it checks (step B3b):** "Save team pack" asks who the file is for (decision 205): the pack you keep, or a copy to send on with a code for each person instead of names, handles and work emails, and without the Circle's secret, your list of reports, project rosters, notes, typed answers (wins, frustrations) or value stories (ADR-0045, decision 206). Picked answers and delivery numbers stay. Costs travel only while "Costs per team" is on (ADR-0040). The CSV export carries codes too. On `/project`, a project whose code is in Azure Repos gets merged pull requests per person a week from the delivery file, and credits show in money. Members opening an invite from a lead who sees cost are told so. All files are synthetic: the invented Circle Harbour and team Osprey (ADR-0025). Run `npm run dev` and open the app in a private window.

| File | What it is |
| --- | --- |
| `team-pack-harbour-kept.json` | The pack the lead of Harbour keeps: 5 Osprey profiles with handles, work emails and names, one with a win, a frustration and a note; the lead and list of reports; costs (EUR, 0.04 per AI credit) with "Costs per team" on; the project "Osprey launch" with a roster of work emails and two Azure Repos repositories; one value story; the Circle's secret |
| `delivery-osprey-by-repo-8-weeks.csv` | A delivery file, one row per repository and week, 5 Oct to 29 Nov 2026: 3 merged PRs a week per repository for 4 weeks, then 5. No names |
| `../team-board/usage-osprey-september.ndjson`, `../team-board/usage-osprey-october-november.ndjson` | The usage export for the same five handles (reused) |

## 1. The project from the delivery file

1. Open `#/explore` and load all four files at once. Profiles shows (5).
2. Click **Project** in the menu. "Osprey launch" shows:
   - **Merged pull requests per person a week**: "2 merged pull requests per person a week"; "40 merged in the 4 weeks, 5 people on the roster used Copilot. Up from 1.2 a week at the start."; the starting point is 5 Oct to 1 Nov 2026.
   - No "Pull requests an agent wrote" card: that needs GitHub's repository report, which has nothing for Azure Repos.
   - **Credits of people working here**: "100 AI credits", then "4 EUR in money, at 0.04 EUR a credit."
3. In Settings, switch **Costs per team** off: the credits card goes away.

## 2. Save a copy to send on

1. Switch **Costs per team** back on. On **Files & data**, click **Save team pack**. A dialog asks "Who is this file for?" with **For you to keep** and **To send on**, each listing what it holds and leaves out.
2. Click **Save copy to send on**. Open the file `team-pack-to-send-on-harbour-….json` in a text editor:
   - every `handle` and `id` is a 16-character code, every `name` is empty;
   - no `pine-dev-sample`, no `@example.com`, no "Pine Avery", no "release notes in ten minutes", no "on leave", no value story, no `secret`;
   - the project "Osprey launch" has `"members": []`; `settings` has `"visibility": "team"`, `"lead": ""` and `"members": []`;
   - `delivery` has 16 rows, and `costs` is there because Costs per team is on.
3. Switch Costs per team off and save the copy again: no `costs` in it now. Save the pack to keep: no `costs` either, and the dialog says so under "Leaves out".
4. Click **Export CSV**: the first column is `code`; no names, handles, wins or frustrations.

## 3. The department lead loads the copy

1. Open the app in another private window and load the copy on Files & data. Profiles shows (5), with codes and no names. Click **Value** in the menu: the board fills from the copy.

## 4. A member is told about cost

1. Switch Costs per team on, then copy the invite link from **Settings** › **Your Circle**: it ends in `&cost=1`.
2. Open it in another private window and go to the Self-assessment. "Who sees your answers" ends with "Your lead can see cost for this team: licences, AI credits and an hourly cost per team, never per person."
