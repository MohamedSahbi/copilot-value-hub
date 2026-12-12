# Test data

Synthetic files for checking a feature by hand, in the running app (`npm run dev`, or the public site once it is live). Every PR that adds or changes something a person can see or try adds its files here (see `AGENTS.md`).

## The app starts empty

The app opens with nothing loaded, on "Start with your question" (step B0). When a README says "the built-in sample", click **Try the demo** first (after every reload too). An invite link skips the question; its empty Team board offers **Try the demo** as well.

**Since B5c:** `/explore` and its tabs are gone. **Files & data** and **Settings** are pages in the menu, and the old **Split metrics** tab is the last card of Files & data ("Split the company usage export per team"). Where an older README says "the Files & data tab" or "the Settings tab", open that page from the menu.

**Since B5a PR 2 (ADR-0058):** the old **Self-assessment** and **Profile & tips** tabs are gone. An invite link opens **Where am I with AI?** (`#/me`), and your own profile file opens there in **Your files**. Steps in older folders that use those tabs no longer apply; `me-tips/` shows the way it works now.

## Layout

One folder per feature, named after what it tests, for example `test-data/costs-per-team/` or `test-data/usage-export-matching/`. Reuse and extend a folder when a later PR changes the same feature, rather than starting a new one.

Each folder has a `README.md` with:

1. **What it checks**: the feature and the PR that added or last changed it.
2. **Steps**: which file to load, on which tab and button (for example: Files & data › Load files), and any setting to change first.
3. **What you should see**: the numbers, labels or messages to expect, including the edge cases (an empty file, a broken line, a stranger's handle, a team under the floor).

Keep the files small: a handful of people and teams is enough to show the behaviour.

## Files the app reads

| File | Loaded from | Format |
|---|---|---|
| Profile file (`cvh.profile/…`) | Files & data › Load files, or Where am I with AI? › Your files › Open your profile file | JSON |
| Team pack (`cvh.teampack/…`) | Files & data › Load files | JSON |
| GitHub usage export | Files & data › Load files (or its "Split the company usage export per team" card), or Where am I with AI? › Your phase | NDJSON (`.ndjson`, `.jsonl`) |
| GitHub repository report (`repos-1-day`) | How is AI helping my project? › Files for this project, or Files & data › Load files | NDJSON (`.ndjson`, `.jsonl`) |
| Delivery file (team-week rows, no names) | Files & data › Load files | CSV with `team_key,week_start,…` |
| AI Fluency export | Where am I with AI? › Your files, or Files & data › Load files (it goes to your own page) | JSON |
| Direct reports or a handle list | Pasted in Settings › Your Circle, or in Split metrics | Text, one handle per line (`.txt`) |

The quickest way to make a profile file or team pack in the current format is to fill the app in by hand and save it, then edit the handles and numbers.

## Rules

- Synthetic only: invented handles (such as `dev-ana-sample`), invented team names, no real company names, no real people, no real exports (ADR-0025).
- No secrets, tokens or links to real tenants.
- Never loaded by the app itself or by the build; e2e tests may read these files, but unit tests keep their own small inline data.
- When nothing changes for the user (docs, CI, refactors), the PR says "No test data: <reason>" instead.
