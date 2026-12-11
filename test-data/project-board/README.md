# Project board (`/project`)

**What it checks (step B4):** the project lead's board, "How is AI helping my project?": setting up a project (repositories and a roster), GitHub's repository report, merged pull requests per person a week against the project's starting point (OUT-01), the share an agent wrote (OUT-02), time to first review (OUT-03), time to first review with PR size from the delivery file for code in Azure Repos (OUT-03, OUT-04), phases of the people on the project (DEP-01), credits of people working here as a range, the "needs 5 people" state, and the demo's two projects. All files are synthetic (ADR-0025). Run `npm run dev` and open the app in a private window.

| File | What it is |
| --- | --- |
| `repos-sample-org-aug-nov.ndjson` | GitHub's repository-level report (`repos-1-day`) for `sample-org/osprey-app`, `sample-org/osprey-api` and `sample-org/kestrel-web`, weekdays 28 August to 27 November 2026. From 1 October more pull requests merge and more are written by the agent. No names in it |
| `roster-osprey.txt` | The five people to paste as the roster |
| `../delivery-data/delivery-osprey-by-repo.csv`, `../delivery-data/delivery-osprey.csv` | Delivery files from the delivery kit (reused): one row per repository and week for `example-org/Birds/osprey-api` and `osprey-web` (Azure Repos), and one row per team and week |
| `../team-board/usage-osprey-september.ndjson`, `../team-board/usage-osprey-october-november.ndjson` | The usage export for the same five handles (reused) |

## 1. Set up a project and load its files

1. Open the app and click **How is AI helping my project?** You see "No project yet" with **Set up a project** first and **Try the demo** next to it.
2. Click **Set up a project**. Name: `Osprey launch`. Repositories: `sample-org/osprey-app` and `https://github.com/sample-org/osprey-api` on two lines. People: paste the first four lines of `roster-osprey.txt`. The help line says "4 people so far; numbers show from 5." Click **Save project**.
3. You see "This project needs 5 people" and no numbers. Click **Edit project**, paste all five lines, and save. You see "Load this project's files".
4. Under **Files for this project**, click **Load files** and pick the repository report and both usage files. You should see:
   - **Merged pull requests per person a week** (the hero): "7 merged pull requests per person a week"; "140 merged in the 28 days, 5 people on the roster used Copilot. Up from 5 a week at the start."; "Starting point: 28 Aug 2026 to 24 Sept 2026". `kestrel-web` is not counted: it isn't in the project.
   - **Pull requests an agent wrote**: "37% of merged pull requests", "Up from 14% at the start."
   - **Time to first review**: "3.5 hours typical wait", "On slow days, 1 in 10 waited 13 hours or more. The typical wait is longer than 3 hours at the start."
   - **Phases: how much work people hand to AI**: "Median phase: Pair"; Assist 2, Pair 1, Delegate 1, Orchestrate 1. Counts only, no names.
   - **Credits of people working here**: "100 AI credits" and "No one on this roster is on another project here".
   - **Files for this project**: "Repository report: 2 of 2 repositories. Delivery file: none of the project's repositories yet. Usage export: 5 of 5 people on the roster found."
5. Click **Files & data** at the bottom: the three files are listed there. Click **Project** in the menu: the board is as you left it.

## 2. A person on two projects

1. Click **New project**. Name `Kestrel`, repository `sample-org/kestrel-web`, people: `sage-lead-sample`, `owl-dev-sample`, `jay-dev-sample`, `wren-dev-sample`, `lark-dev-sample`. Save.
2. Kestrel shows the agent share and review time (the repository has enough pull requests), but "Not enough people" for the per-person number and the phases: only one person on its roster is in the usage export.
3. Pick **Osprey launch** again: credits now read "About 90 AI credits" (`sage-lead-sample`'s credits count half), with no low and high ends: one person is on both projects, and high minus low would be their credits. The line under it says the ends show when at least 5 people are on other projects and at least 5 are not.
4. Pick **Kestrel** again: under **Files for this project** the line reads "Usage export: fewer than 5 of 5 people on the roster found.": under 5, the board never says how many, so no one can be checked one by one.

## 3. Costs per team off

Open **Settings**, switch off **Costs per team**, and go back to **Project**: the credits card is gone, and the hero says "Credits of people working here show when Costs per team is on in Settings."

## 4. The demo

Reload, open **How is AI helping my project?** and click **Try the demo**. Two invented projects, "Checkout revamp" and "Fleet map", show every card; `dev-jan-sample` is on both, so each credits card shows only "About … AI credits". **Leave the demo** takes both projects away again.

## 5. Team pack

With the Osprey project set up, go to **Files & data**, load `../adapter-layer/team-pack-osprey-profiles.json` (a team pack needs profiles; answer "Not now" if it asks about the Circle), then **Save team pack**, reload the page, and load the pack: the project, its repository days and its starting point come back. Phases and credits come back because the five people have profiles in the pack; roster people without a profile would lose their usage days (Backlog).

## 6. Code in Azure Repos: the delivery file

1. Reload, open **How is AI helping my project?**, click **Set up a project**. Name `Osprey on Azure`. Repositories: `example-org/Birds/osprey-api` and `https://dev.azure.com/example-org/Birds/_git/osprey-web` on two lines. People: all five lines of `roster-osprey.txt`. Save.
2. Under **Files for this project**, the list names the delivery file. Click **Load files** and pick `../delivery-data/delivery-osprey-by-repo.csv`. You should see one wide card, **Time to first review, with PR size**: "4 weeks, 2 Nov 2026 to 29 Nov 2026: 30 merged PRs.", "9 hours median" (1 PR in 10 waits 40 hours or more) and "125 lines changed, median" (550 at p90). No hero number: that needs the repository report and the usage export. The files line says "Delivery file: 2 of 2 repositories."
3. Click **Edit project** and keep only `example-org/Birds/osprey-api`: 12 merged PRs, so the review time says "Not enough data" and PR size shows 100 lines.
4. Load `../delivery-data/delivery-osprey.csv` (one row per team): a warning says it has one row per team, not per repository, so it can't show for a project.
5. With a GitHub project (section 1) and a delivery file for its repositories, the delivery card takes the place of the GitHub review card, because it adds PR size.
