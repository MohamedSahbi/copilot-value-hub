# Plan: finished work

Finished steps and closed Backlog items, moved out of [plan.md](plan.md) so it stays short. Read only the row you need.

## Setup (done)

| Step | What | Status |
|---|---|---|
| 1 | Add skills: find existing ones first, write only what's missing | Done (see skills.md) |
| 2 | Grill every decision, including all v2.5 plan decisions | Done: 42 decisions |
| 3 | Write ADRs (one file each + index) in `docs/adr/` from the decision log | Done: 30 ADRs, all accepted |
| 4 | Set up the repo `copilot-value-hub` (personal, MIT) and move in the demo, docs, ADRs | Done: private repo MohamedSahbi/copilot-value-hub, CI green |

## Build v1 (agreed 7 Dec 2026)

One thread and one PR per step. Each thread ends with a handover prompt for the next step.

| Step | What | ADRs | Status |
|---|---|---|---|
| 1 | Clean base: Dependabot PRs merged (#1, #6, #9), done in PR #10 and closed (#2, #4, #5, #7) or closed for Vite 8 (#8); Vitest unit tests, Playwright + axe-core smoke test in CI | 0026 | Done (PR #10) |
| 2 | Circle wording ("room/solo" to Circle) and the visibility choice on the upload page. Install Impeccable first. Done: "Your Circle" in Settings (name, team level or each person, coaching note, invite link), "Who sees your answers" on the Self-assessment, team level hides names on the Team board | 0008, 0010, 0019 | Done (PR #12) |
| 3a | Read files safely: zod schemas and tolerant parsers for every file (skipped items reported), NDJSON streamed in a web worker, CSV formula-guard round-trip, handle matching (suffix setting, unmatched list, manual pairs in the team pack), group floors as a Circle setting | 0027, 0021, 0032 | Done (PR #13) |
| 3b | Profile file v2 and team pack v2: Fluency per machine (added together), context notes, Circle name and view in the file, tip ticks in the file (not in team packs), "Open your profile file", "forget me on this device", confirm a view switch, clear `?circle=` from the address, file size limits, "Your team" in the invite (prefills the team) | 0022, 0005, 0018, 0010, 0027 | Done (PR #19) |
| 3c | The Circle knows its lead and direct reports: the lead's handle, up to 50 reports, "count my own answers" (default on), "N of M shared" on the board, "Waiting for" and "Not in your Circle" with "Add to Circle" in Files & data. The list is never in the invite and not kept by the browser | 0033 | Done (PR #20) |
| 4a | `docs/metric-definitions.md` (every formula, source, confidence), every "How this is calculated" panel in its wording, credits, lines and agent days read from the usage export, radar text alternative, small step 4 Backlog fixes (decisions 57–62) | 0029, 0005 | Done (PR #21) |
| 4b | Typed costs per team (with hourly cost), question bank v2 with three unscored Experience questions, value chain charts (training vs Fluency change, credits vs output, paid vs active seats), Experience lens, ROI range. Impeccable init with Mohamed first | 0003, 0004, 0016 | Done (PR #22) |
| 5a | Ship: code-split the bundle (first load 1,213 kB to 561 kB, 366 to 179 kB gzip), GoatCounter on the public build (fixed page names, named events, never the address), footer (repo, mohamedsahbi.com, running version), Light / Dark / System, release-please (0.x, conventional commits, squash merges), release assets with SHA-256 checksums, Pages deploy from each release, CI and process Backlog items | 0024, 0030, 0006, 0028, 0022, 0031 | Done (PR #25) |
| 5b | Numbers and privacy fixes from the Backlog (decision 69); Mohamed's additions: a Settings switch for costs per team, "What to do next" on Investment, "On this page" (decisions 82-84) | 0032, 0033, 0029 | Done (PR #27) |

Step 5 is two PRs (decision 69): 5a ships, 5b fixes numbers and privacy items. Six Backlog items moved to "after v1". Versions stay below 1.0 (decision 70).

Not in v1: Vite 8 upgrade (needed for `@vitejs/plugin-react` 6; Dependabot PR closed). Self-hosted storage layout and a tool-neutral rename stay in "Later" (open-questions.md).

## After v1

One small PR per change. Mohamed's own requests come first, then the "after v1" Backlog rows below. Order (Mohamed, 7 Dec): A2 fuller demo, A3 docs and CI, then numbers, charts, and people (Voices, wellbeing nudge).

| Step | What | ADRs | Status |
|---|---|---|---|
| A1 | Empty start: a landing page (assess yourself, set up a Circle, load files, try the demo); the demo with a sample profile and "Leave the demo" (decisions 85-86) | 0010, 0022, 0024 | Done (PR #28) |
| A1b | UX fixes: "On this page" moves from the bottom-right corner to the top right, in the sticky header; Score by team fits on screen without sideways scrolling (decisions 88-89) | | Done (PR #31) |
| A2 | Fuller demo: invented usage and costs per team, so Investment and the value chain show; exports leave the demo out (decision 87) | 0022, 0025 | Done (PR #30) |
| A3 | Docs and CI: DESIGN.md from the current look (Impeccable `document`), a PR check for "How to test" or "No test data:", actionlint in CI (decisions 90-92) | 0030 | Done (PR #33) |
| A4 | Numbers: flag an export far from a month, a cleared team stays cleared, honest currency labels with the demo and with three labels (decisions 93-95) | 0022, 0029 | Done (PR #34) |
| A5 | Charts: hover and keyboard tooltips on the value chain dots, dark mode checked in the browser (decision 96) | 0028 | Done (PR #35) |
| A6 | People: a wellbeing note on your own profile, Voices rotate across teams (decisions 97-98) | 0003, 0010 | Done (PR #36) |
| A7 | What's new page: release history from CHANGELOG.md, Coming next, and feedback through a GitHub issue form (decision 100) | 0024, 0028, 0030 | Done (PR #38) |
| A8 | Mohamed's request (8 Dec): "Files loaded in this tab" on Files & data (memory only, newest first, what each file added or why not); a shorter "Before you read this board", one situation per screen so it fits a phone | 0022, 0028 | Done (PR #39) |
| A9 | Small teams: the Settings block becomes "Hide teams with fewer than N people", 5 by default, lowerable to 1, 2 or 3; teams under N are combined into a "Small teams combined" row; the board says how many and where to change it; invite links without `min` mean 5; saved values stay (decisions 126–127). Own small PR with tests and test data, before B0, after ADR-0044 is accepted | 0044, 0032 | Done (PR #42, PR #44) |

## Boards

Finished steps of the boards stage; the stage itself is in [plan.md](plan.md).

| Step | What | Depends on | ADRs | Status |
|---|---|---|---|---|
| A0b-2 | Adapter layer, part 2, PR 2: canonical rows for the Fluency export and profiles (`SurveyResponse`); the old tabs' agent days follow ADR-0047; code review from `totals_by_feature` (decision 154); `Map` counters; GitHub's newest cohort names on screen and the "Chat-first users" check (from PR #48); views that still read the per-person usage summary move to canonical rows where a board needs them (none yet: B1 and B2 read the canonical rows; `/explore` stays until B5) | A0b-1 | 0042, 0047 | Done (PR #50) |
| B1a | `/me`, PR 1 (decision 168): quick pass of 6 questions with a first result on two axes, "Sharpen this result", change since last time, 1–2 tips, results kept in your own profile file and never in a team pack. D-05 decided (166) | B0, A0b | 0037 | Done (PR #52) |

| B1b | `/me`, PR 2: phase per tool with "How GitHub classifies you" (own page only, teams see counts, D-09, ADR-0049), beside the result, never merged; phase change; own credits privately; private phase goal; the learning habit (decisions 174–176) | B1a | 0043, 0049 | Done (PR #54) |
| B2 | `/team`: DEP-01 movement, ADO-01 funnel, ADO-03, OUT-03 with OUT-04 where data exists, EXP-05, playbook cards; optional "show in GitHub's terms". OUT-03, OUT-04 and EXP-05 say which file fills them until O1 and the community file exist; D-06 decided (decision 170) | B0, A0a; D-06 | 0038, 0043, 0044 | Done (PR #51) |
| B4 | `/project`: project scope (repos + roster), repo-level report adapter, delivery tiles against the project's baseline, credits range as context. D-01 decided (decision 185); roster rule in ADR-0054 (decision 186) | B0, A0; D-01 | 0039, 0044, 0054 | Done (PR #60) |
| B3a | `/value` board (decisions 201–204, layout D): a strip of changes since the start in plain words; OUT-01 with OUT-04, OC-01 with OC-02 from the delivery file (any repo host, decision 203); DEP-01 for every team; EXP-01; OC-06 value stories (in memory and the team pack); the cost view (the "Costs per team" switch, now off by default) with break-even, INV-01, INV-03 and ROI with the share of saved time (no default, typed on the board, decision 201); one-page export (print); one shared card for `/team`, `/project` and `/value` | B2, O1; D-04 and r (decision 201) | 0038, 0040, 0041 | Done (PR #64) |
| O2 | Your files for `/me`: the O1 skill gets a second job (runs the AI Fluency command, gathers your profile file and older results into one folder, says to ask your admin for the usage export) and `/me` gets one "Load my files" button that sorts files by what is inside (decision 183) | O1 | 0042 | Done (PR #61): decisions 198–199, ADR-0055 |
| O1 | Outcome import kit: CSV templates and a small `gh` / Azure DevOps script producing team-week delivery rows (no person IDs), Azure DevOps first, then GitHub; one agent skill that asks the setup questions, runs the script and checks the CSV (decision 182) | A0; V-06, V-07; D-03 answered (decision 182) | 0042 | Done (PR #59): ADR-0050 to ADR-0052, decisions 190–196 |
| B3b | Sharing rules for what leaves the Circle (decisions 202, 205, 206): "Save team pack" asks who the file is for; a copy to send on and the CSV export carry codes (ADR-0045, AT-11), no secret, list of reports, project rosters or typed text; packs carry no costs while "Costs per team" is off; members told "Your lead can see cost for this team" through the invite; delivery rows in both packs; `/project` credits in money and OUT-01 from the delivery file | B3a | 0040, 0045 | Done (PR #65) |
| B3c | Cost quick start (developer cost bands, labelled Estimated, never prefilled) and sharing the `/me` result with the lead (a consent tick each time), split from B3b (decision 207). Mockups first | B3b | 0004, 0040 | In progress (`feat/cost-quick-start-and-sharing`) |

## Quality

| Step | What | Depends on | ADRs | Status |
|---|---|---|---|---|
| U1 | `/me` file loading (Q2, F3): one card that names every file `/me` takes and loads them at once, per-card buttons become "Add another", one green button per screen. Options as pictures first | Q2 | 0055, 0056 | Done: one "Your files" card (`feat/me-file-loading`, decision 211) |
| U2 | One name, one look (Q2): the Backlog rows marked U2. Done in two PRs: the Q2 fix-now items (`fix/q2-ux-findings`: F6, F7, F8, F13, F14, F15) and `fix/boards-one-look` (F5, F9, F10, F11, F12, F16, F18, F19, F21, F23 on `/team`, `/project`, Reference and `DESIGN.md`). `/me`'s items (F4, F20, and F9's AI Fluency card) go with B5a | Q2 | 0037, 0038 | In review |
| U1 | `/me` file loading | Q2 | 0055 | Done (PR #72) |
| B3c | Cost quick start and sharing the `/me` result with your lead, plus the invite cost-flag row from PR #65 (row in Boards) | U1, B3b | 0004, 0040 | Done (PR #74) |
| U2 | The rest of one name, one look (row in Quality), without the `/me` items (F4, F20, F23, `/me`'s part of F9: they go with B5a). Also F10 (the `/team` demo opens on a team with a next step) and F21 (the "Loaded …" message) | Q2 | 0037, 0038 | Done (PR #73) |
| B5b | One place for leads: `/team` takes the team's More questions in one card (decision 223); costs are typed per team on `/value` with a team picker, folded to one line per team when several show (decisions 224, 226); the Team board and Investment tabs left `/explore` (decision 225); Split metrics waits for B5c | B3c, U2 | 0037, 0038, 0040 | Done (PRs #78, #80) |

## Closed Backlog items

| Item | From | Suggested step |
|---|---|---|
| ~~Quick question 6, "Reviewers rarely send my AI-assisted PRs back for rework", with "Rarely true … Always true" answers is a double negative: word it positively, as a new question bank version (ADR-0016)~~ Done in B5a (PR 1): question bank 3 words it "My AI-assisted PRs pass review without major rework" | Q2 (F4) | B5a |
| ~~`/me` "3 Delegate (phase 3 of 4)" on a 0 to 4 scale, next to GitHub's "Phase 1 · Code-first": two phase numbers in one card. Say "on a scale of 0 to 4" and show GitHub's label without its number~~ Done in B5a (PR 1) | Q2 (F20) | B5a |
| ~~`/me`: the demo's AI Fluency card holds one line. Leave it out and let the hero say what fills it, as `/team` does since `fix/boards-one-look`~~ Done in B5a (PR 1): the demo shows an invented file; without one the result says what fills it | Q2 (F9) | B5a |
| ~~Two question sets: `/me` asks 14 questions (spec section 7), the old Self-assessment 42 (ADR-0016). Decide whether the 42 stay (as "more questions" on `/me`, reusing your 14 answers) or go in B5, so a person is never asked the same thing twice~~ Decided 11 Dec (decision 218): the 42 go; `/me` asks the 4 the KPIs need and 4 about your situation | Mohamed (9 Dec) | ADR, before B5a |
| ~~/me on a phone runs 660 px wide on a 412 px screen: the AI Fluency command's line keeps "Add your data" from shrinking, and the card covers "Open your profile file" so a tap can't reach it. Let the grid's cards shrink (`me.tsx`), and add a "no sideways scroll at phone size" check to the phone journeys (axe doesn't catch it) | Q2 (F1) | Done: the `/me` grids shrink, and every page is checked for sideways scroll at phone size~~ |
| ~~Only `/value` links to the other boards: give every board the same bottom row (the other questions, then Reference, Files and data, Settings) | Q2 (F6) | Done: every board ends with the other boards, then Reference, Files & data, Settings~~ |
| ~~One KPI (DEP-01), four card titles: "Your phase", "Movement between phases", "How much work people hand to AI", "Phases of the people on the project". Use one | Q2 (F7) | Done: "Phases: how much work people hand to AI" ("Your phase: …" on `/me`)~~ |
| ~~`/project` "Time to first review … Up from 3.7 hours at the start": "up" reads as good for a longer wait. Say what it means ("longer than …"), as `/value` does | Q2 (F8) | Done: "The typical wait is longer than … at the start"~~ |
| ~~The "Files and data" button opens the "Files & data" tab: one name | Q2 (F13) | Done: "Files & data" everywhere~~ |
| ~~One action, four labels: "Load my files", "Load your own files", "Load files", "Choose files". One label | Q2 (F14) | Done: "Load files"; `/me`'s "Load my files" goes with U1~~ |
| ~~`/team` "Change in Settings" is plain text; the same sentence on `/value` links | Q2 (F15) | Done: "Settings" links on every board~~ |
| ~~Demo handles (`tbroz`, `lvesela`, `jsvoboda` …) look like real GitHub logins; ADR-0025 and `test-data/` use invented `-sample` handles. Check them and switch if any is a real account | Q2 (F22) | Done: the demo's handles are `dev-<name>-sample`~~ |
| ~~`/team`'s hero and its empty "Nothing is loaded yet" card have no Quiet Wash fill, unlike `/me`, `/value` and `/project` | Q2 (F5) | Done: hero and empty cards have the wash~~ |
| ~~Cards with nothing to show are drawn: `/team` "Reuse and community" (no file fills it yet) and "Ready for a next step: Not enough data"; the demo's AI Fluency card on `/me` holds one line. Leave them out and let the hero name what fills them (`DESIGN.md`) | Q2 (F9) | Done on `/team`: no empty cards, the hero says what fills "Ready for a next step"; `/me` goes with B5a~~ |
| ~~The `/team` demo opens on a team with no next step ("No signal needs attention right now"), so the board's promise never shows until you switch team | Q2 (F10) | Done: the demo opens on the first team with a next step~~ |
| ~~KPI codes (DEP-01, OUT-03 …) are the only words on the links beside card titles: give them visible words, or move them into "How this is calculated" | Q2 (F11) | Done: "Definition: <KPI name>" links; codes only on Reference~~ |
| ~~Confidence shows two ways: badges on cards, "How sure: …" text in the `/value` hero; the PR size tile mixes a card badge and an inline badge. One pattern, written in `DESIGN.md` | Q2 (F12) | Done: "How sure: Solid" in words, written in `DESIGN.md`~~ |
| ~~`/project` with files loaded elsewhere but no project skips "No project yet" (and its "Try the demo") and shows "Files for this project" before a project exists | Q2 (F16) | Done: "No project yet" first; "Files for this project" once a project exists~~ |
| ~~Reference, "How to read every KPI": plain words for "quality pair", "scope's own baseline", "surface", "matched cohort", "Sessions S1 to S4", `ai_adoption_phase` (in `docs/metric-definitions.md`) | Q2 (F18) | Done: plain words in "How to read every KPI"~~ |
| ~~Three column widths: boards 976 px, Start and Reference 848 px, `/explore` 1232 px (at 1280). Choose them on purpose and write them in `DESIGN.md` Layout | Q2 (F19) | Done: boards and Reference 976 px, Start and What's new 848 px, in `DESIGN.md` Layout~~ |
| ~~The "Loaded …" message after loading files covers cards and stays when you move to another board | Q2 (F21) | Done: messages close when another page opens~~ |
| ~~`DESIGN.md` says the demo bar offers "Open the sample profile"; only `/explore`'s does. Update `DESIGN.md` or add it on `/me` | Q2 (F23) | Done: `DESIGN.md` describes the bar each page has~~ |
| ~~Run `e2e/accessibility.spec.ts` at phone size too | PR #68 review round 1 | Done in Q2: every page at phone size, empty and with the demo~~ |
| ~~Accessibility check for open dialogs, Settings and Files and data states, not only each page as it opens | PR #68 review round 1 | Done in Q2: Settings, Files & data, "Before you read this board" and "Save team pack"~~ |
| ~~The Reference page leaves out the break-even "Detail" table, which holds "no ROI until r is set": put that rule in Part 3 in plain words | PR #46 review round 1 | Done in B3a: OUT-01 row and break-even text in Part 3~~ |
| ~~`/team` and `/project` each have their own Tile and "not enough" card: move them to one shared component | B4 | Done in B3a: `src/features/board-tile.tsx`~~ |
| ~~`/project` (B4): fill its delivery tile from the delivery rows (`state.delivery`, `src/data/delivery.ts`) once both are on main; rows with a `repo_key` (decision 194) can match the project's repos directly~~ Done in PR #60 (decision 197) | O1, B4 thread | whichever merges second |
| ~~A lead who types a handle and its email on two lines gets two reports, and one profile then counts for both: merge list entries one profile matches, or hint at it~~ Done in B2: a profile that carries both joins the two entries | PR #49 review round 1 | B2 |
| ~~A baseline from one load holding two exports (October and November together) uses the latest 28 days: decide whether it should use the earliest (ADR-0038 "first import")~~ Done in B2: the team's first 28 days, or its latest when too few people are in them (decision 171) | PR #47 review round 1 | B2 |
| ~~The older tabs still count `used_agent` as agent work ("Agent days share", "Features used", agent-days lines in metric-definitions, `src/data/files.ts`); phases now call it chat (ADR-0047). Align them when those views move to canonical rows, and say on the Reference page which each number uses~~ Done in A0b-2 | PR #47 review round 4 | A0b-2 |
| ~~The reports list keeps two people when a later line joins two entries (`ana`, then `ana@example.com`, then `ana ana@example.com`), so one profile counts as 2 of 2 shared: merge them into one~~ Done in A0b-2 | PR #49 review round 3 | A0b-2 |
| ~~Code review signal: GitHub's field reference lists `code_review_active` and `code_review_passive` as `totals_by_feature` values (decision 154). Read them next to the `used_copilot_code_review_*` flags; `totals_by_client` "code_review" stays unused (decision 153)~~ Done in A0b-2 | PR #47 review round 4 | A0b-2 |
| ~~Give e2e its own tsconfig instead of adding the DOM lib to tsconfig.node.json~~ Done in 5a (`tsconfig.e2e.json`) | PR #10 review | 5a |
| ~~Radar chart is aria-hidden with no text alternative~~ Done in 4a: a visually hidden table of the same scores | PR #10 review | 4a |
| ~~`parseCsv` keeps the `'` that `csvCell` adds, so "-2" round-trips as "'-2": decide and test~~ Done in 3a: the guard is removed on read | PR #10 review | 3 |
| ~~Fail e2e on axe "moderate" findings once current ones are fixed~~ Done in 5a: none were left, e2e now fails on moderate | PR #10 review | 5a |
| ~~e2e first-visit test: also close the auto-opened guide and check focus lands on "Before you read this board"~~ Done in step 2 | PR #10 re-review | 2 |
| ~~Run `/impeccable init` with Mohamed to write PRODUCT.md~~ Done in 4b (from a clone of pbakaus/impeccable). `/impeccable document` done in A3 (`DESIGN.md`). The rest (installing Impeccable in the repo) is an open row in plan.md | Step 2 | after v1 |
| ~~Files & data still lists names and handles in a team-level Circle~~ Closed in 3a: kept, the lead needs them to manage files and pair usage rows (decision 49) | Step 2 | 3 |
| ~~Ask to confirm when the view is switched after profiles are loaded, or changed by loading a team pack~~ Done in 3b | PR #12 review | 3b |
| ~~axe-scan the team-level "No profile of yours yet" state on Profile & tips~~ Done in 3a (`e2e/data-rules.spec.ts`) | PR #12 re-review | 3 |
| ~~Team level: Board team rows and Voices can point to one person~~ Done in 3a: floors are a Circle setting, rows show the head count and members are told (ADR-0032) | PR #12 re-review | 3 |
| ~~Show the Circle name and view in the profile file preview, and record the view the member saw in the file~~ Done in 3b | PR #12 review | 3b |
| ~~GoatCounter must never send the invite hash (`#/?circle=…`) as the page path~~ Done in 5a: fixed page names, unit and e2e tests | PR #12 review | 5a |
| ~~Remove `?circle=…&view=…&min=…` from the address after it is read~~ Done in 3b | PR #12 review | 3b |
| ~~Unit test that a `__proto__` key changes no prototype~~ Done in 3b | PR #13 review | 3b |
| ~~Size limit for loaded files~~ Done in 3b: 20 MB for JSON/CSV, 500 MB for streamed usage NDJSON | PR #13 review | 3b |
| ~~Two usage logins that match one profile: show the duplicate~~ Done in 3b | PR #13 review | 3b |
| ~~`uncsvCell` and hand-typed CSVs~~ Done in 3b: documented and accepted in `src/lib/csv.ts` | PR #13 review | 3b |
| ~~zod adds about 108 kB (31 kB gzip) to the main bundle~~ Done in 5a: file readers and tabs load on first use; full zod kept (decision 75). The NDJSON worker (111 kB) loads only when a usage export is read | Step 3a | 5a |
| ~~Fluency "same export" check: two exports with no `generatedAt` or `sessions` and the same stages count as one file, so two real machines could be refused. Add more fields to the key~~ Done in 5b: the key adds the stage, label, categories, signals and values | PR #19 review | 5b |
| ~~Reviewer round count in `pr-review` step 7 reads only the first 100 comments~~ Done in 5a: pages through all, counts only `## PR review, round ` | PR #24 review | 5a |
| ~~The test-data rule is only in decision log 67~~ Done in 5a: in ADR-0031, now accepted | PR #24 review | 5a |
| ~~Light CI check that the PR body has a filled "How to test" or a "No test data:" line~~ Done in A3 (`pr-body.yml`) | PR #24 review | after v1 |
| ~~Wording-only edit rule for accepted ADRs~~ Done in 5a: ADR-0034, `decision-check` step 7 and the ADR README | PR #24 review | 5a |
| ~~Opening another Circle's invite replaces this browser's saved Circle settings without asking. Ask first when saved settings differ~~ Done in 5b: asks "Join the Circle?" when the saved Circle differs | PR #19 review | 5b |
| ~~The Fluency context note callout shows even with no Fluency file attached~~ Done in 4a | PR #19 review | 4a |
| ~~Drop `tipMarks` when reading a hand-made team pack~~ Done in 4a | PR #19 review | 4a |
| ~~"Open your profile file" without a saved handle (or a file without a handle) accepts a member's file not loaded in Files & data first. Ask "Is this you?" with the name before opening~~ Done in 5b: asks "Is this you?" with the name | PR #19 re-review | 5b |
| ~~Removing the last Fluency file leaves its pre-filled stages in the answers: say they stay, or offer to clear them~~ Done in 5b: says the stages stay, with "Clear those stages" | PR #19 re-review | 5b |
| ~~Loading an older team pack without `lead` or `countLead` clears them~~ Done in 4a: the current values are kept | PR #20 review | 4a |
| ~~A lead who adds their own handle to the reports list counts as both~~ Done in 4a: counted as Lead only, and Settings says so | PR #20 review | 4a |
| ~~The lead's handle in the Circle and the Self-assessment handle are saved separately. Prefill one from the other~~ Done in 5b: Circle setup offers the saved handle, and the lead's handle is remembered when none is saved | PR #20 review | 5b |
| ~~"Open in new tab" on a Self-assessment section link opens `#sec-…` as a route ("Page not found"). Have the router treat `#sec-*` and `#work` as in-page anchors~~ Done in 5b: section links open as in-page anchors | PR #20 review | 5b |
| ~~Interactions, code generations and acceptances still read a missing field as 0 (`num()`, `.catch(0)`): leave them out like credits~~ Done in 5b: left out when missing, never 0 | PR #21 review | 5b |
| ~~Investment: with the usage export loaded, a team with no matched people falls back to self-reported usage silently. Say per team which source was used, in the panel~~ Done in 5b: the panel names which teams use which source | PR #21 review | 5b |
| ~~"Add to Circle" room check leaves the lead out while `settings.members` may still hold the lead's handle: drop the lead from `members` on save, or count it~~ Done in 5b: the room check counts the saved list as is (`hasRoom`) | PR #21 review | 5b |
| ~~`packSettings` uses `as unknown as Record<string, unknown>`: replace with a typed per-key copy~~ Done in 5b: typed per-key copy | PR #21 review | 5b |
| ~~`definitions.test.ts` checks each app sentence is in the doc, not that each Part 1 doc row is used by a panel: add the reverse check~~ Done in 5b: reverse check, and every definition is used | PR #21 review | 5b |
| ~~Value chain charts have native SVG `<title>` tooltips only; add a keyboard-reachable hover layer (dataviz skill) and a dark-mode screenshot check~~ Done in A5 (`e2e/charts.spec.ts`) | Step 4b | after v1 |
| ~~Compare the dark-mode chart screenshots with stored baselines (`toHaveScreenshot`)~~ Dropped: the value chain charts go with `/explore` (decision 124); boards get their own checks | PR #35 review | dropped |
| ~~With many teams every chart dot is a tab stop~~ Dropped for today's charts (decision 124); keep one tab stop per chart in mind for board charts | PR #35 review | dropped |
| ~~Wellbeing nudge on the developer's own profile when frustration is high or practice time is none (ADR-0003; not a number)~~ Done in A6 (decision 97) | PR #22 review | after v1 |
| ~~Value chain should follow sections switched off (ADR-0015): no lens when Experience is off, no self-rated stage change when Fluency is off~~ Done in 5b | PR #22 review | 5b |
| ~~Investment shows two head counts: the quadrants count every assessment, the value chain the latest per person. Use one rule, or say which~~ Done in 5b: both use the latest per person | PR #22 review | 5b |
| ~~"Credit price or total" is reported missing when the export has no credits but a price is typed: say the export has no credits~~ Done in 5b: says the export has no credits | PR #22 review | 5b |
| ~~Flag a usage export covering much more or less than a month next to the value chain (decision 58)~~ Done in A4: a note under Value chain outside 21-42 days | PR #22 review | after v1 |
| ~~The export period spans every loaded usage row: October's rows for people missing from November's export stay and make it read "much more than a month". Name the oldest export in the note, or offer to drop rows older than the newest export~~ Done in A0a: the note names the oldest export and how to use one month only (decision 148) | PR #34 review | A0 |
| ~~Several teams with no one matched to the usage export: the seats chart shows every paid seat as idle. Say "no one matched" instead~~ Done in 5b: says no one matched | PR #22 re-review | 5b |
| ~~Voices take the first comments in load order, so one team can fill every card: rotate across teams~~ Done in A6 (decision 98) | PR #22 re-review | after v1 |
| ~~The cost currency is the first one loaded (page, then packs in order). Show both and ask when a pack's currency differs~~ Done in 5b: asks which label to use | PR #22 third review | 5b |
| ~~A team whose costs were cleared on purpose is filled again by an older pack (clearing leaves no stamp). Stamp a clear too~~ Done in A4 | PR #22 third review | after v1 |
| ~~When credits are hidden by the floor, "credit price or total" is reported missing: say the credits are held back for a small group and ask for the month's total~~ Done in 5b: says they are held back for a small group | PR #22 third review | 5b |
| ~~Cost stamps use the lenient `Date.parse` ("1" parses; a stamp with no time zone is local time). Accept only ISO 8601 with a time zone~~ Done in 5b: ISO 8601 with a time zone only | PR #22 fourth review | 5b |
| ~~A team pack with costs but no profiles or usage is dropped with "no profiles found". Keep its costs and say so~~ Done in 5b: its costs load, and a pack with no settings keeps the page's Circle | PR #22 fourth review | 5b |
| ~~`release.yml`: build and test with `contents: read`, upload the archives in a second job with `contents: write`~~ Done in 5b: build job read-only, upload job writes and checks the sums | PR #25 review | 5b |
| ~~A saved Dark theme can flash light before `main.tsx` runs: set it earlier from a small `'self'` script (the CSP allows no inline script)~~ Done in 5b: `public/theme.js` sets it before the app loads | PR #25 review | 5b |
| ~~"On this page" watches the whole page on every DOM change~~ Dropped: the tab pages go with `/explore` (decision 124) | PR #27 review | dropped |
| ~~The "On this page" corner button can cover the last row's actions or toasts in the bottom-right corner~~ Done: the button moved to the header, top right (decision 88) | PR #27 review | after v1 |
| ~~New panel notes on Investment (usage source per team) and the value chain ("costs off", "none matched") are not in `definitions.ts`~~ Done in A0a | PR #27 review | A0 |
| ~~Add actionlint to CI, so a broken workflow file (like a duplicate key) fails a PR~~ Done in A3 (`actionlint` job in `ci.yml`) | PR #27 review | after v1 |
| ~~`pr-body.ts`: decide whether "How to test" needs a numbered step~~ Done: a step is any line besides "Test data:", numbered or not; a "Test data:" line alone fails | PR #33 review | CI/docs PR |
| ~~`pr-body.ts` edge cases: colon outside the bold, `<reason>` in backticks, a bare `###` line~~ Done: all three handled, with unit tests | PR #33 review | CI/docs PR |
| ~~DESIGN.md status tints: dark `-200` text, amber and red borders on notes, wrong answers~~ Done: the Status tints line describes amber, red and green as used | PR #33 review | CI/docs PR |
| ~~With three or more currency labels, the warning points to the Currency label on Investment, which is hidden while "Costs per team" is off; word it for both states. Add an e2e for the three-label path~~ Done in A4 | PR #27 re-review | after v1 |
| ~~The three-label currency warning shows before the load is committed: show it only once the load succeeds~~ Done in A4 | PR #27 re-review | after v1 |
| ~~Team packs and the CSV export include the demo's invented people while the demo is on: leave them out, or warn~~ Done in A2: left out, and Files & data says so | PR #28 review | A2 |
| ~~First visit: check focus lands inside whatever opens first (today the leader guide after "Try the demo")~~ Done in B0: a new page focuses its heading unless it placed focus itself; the guide keeps focus after "Try the demo" (`e2e/first-visit.spec.ts`) | PR #28 review | B0 |
| ~~A currency label set to EUR by hand before the demo, with no costs typed, is cleared on leaving the demo: remember where the label came from instead of comparing it with "EUR"~~ Done in A4 | PR #30 review | after v1 |
| ~~A pack in another currency loaded during the demo relabels the demo teams' invented EUR numbers until the demo is left: show demo costs only while the label is still theirs~~ Done in A4 | PR #30 re-review | after v1 |
| ~~Phones still scroll Score by team sideways~~ Dropped: Score by team goes with `/explore` (decision 124); boards never scroll sideways | PR #31 review | dropped |
| ~~Whichever of PR #30 and PR #31 merges second: check decisions 87-89 are in order and the plan rows show the real status~~ Done in PR #31: 87-89 in order, A1, A1b and A2 rows up to date | PR #31 review | A1b |
| ~~The "no profile here" checks can disagree: Investment uses counted records, the load message uses all records, so a team whose only member is a lead who does not count their own answers gets a wrong Investment note. Use the same records in both, or word the note for that case~~ Dropped: Investment goes with `/explore` (decision 124) | PR #34 review round 4 | dropped |
| ~~The load message names teams with no profile only when a pack replaced their costs; teams whose newer costs were kept, or whose costs were only cleared, are named only on Investment~~ Dropped: Investment goes with `/explore` (decision 124) | PR #34 review round 4 | dropped |
| ~~PRODUCT.md positioning line "A value and progress board, never a spend or punishment board" once ADR-0035 is accepted~~ Done in B0 | ADR-0035 | B0 |
| ~~When ADR-0036 and ADR-0037 are accepted, set ADR-0029 and ADR-0002 to "amended by" in the ADR index~~ Done in B0 | PR #40 review | B0 |
| ~~List the open owner decision r (decision 119; matching people, D-02 and D-08 were decided 8 Dec) under "Open, to be decided later" in `docs/adr/README.md`~~ Done in A0a | PR #40 review | before A0 |
| ~~When ADR-0044 is accepted, mark ADR-0032 "defaults and small-team display superseded by ADR-0044" in the ADR index~~ Done in A9 | PR #40 review round 2 | A9 |
| ~~When a Circle's creator lowers the minimum team size below what a member agreed to, show the lead a note~~ Done in A9: the higher number a member agreed to applies while their answers are loaded, and Settings says so (decision 130) | PR #40 review round 3 | A9 |
| ~~"Small teams combined" row: pick a label for when a team at or above N joins it~~ Done in A9: same label with its counts (decision 128) | PR #40 review round 4 | A9 |
| ~~"Small teams combined" row: comments and the Team filter~~ Done in A9: comments show, signed "Small teams combined" with no team or role; the row can't be picked in the Team filter (decision 129) | PR #40 review round 4 | A9 |
| ~~A9 acceptance test: the whole Circle together under N shows only the empty state~~ Done in A9 (`e2e/data-rules.spec.ts`, `test-data/small-teams/`) | PR #40 review round 5 | A9 |
| ~~Counters keyed by file text (`unknownLabels` in `phases.ts`, `Warnings` in `canonical.ts`): use a `Map` or `Object.create(null)`, so labels like `constructor` or `__proto__` count correctly~~ Done in A0b-2 | PR #47 review round 1 | A0b-2 |
| ~~Settings with N = 1 reads "Hide teams with fewer than 1 person": say "Show every team" for 1, as the option does~~ Done in B0 | PR #42 review round 2 | B0 |
| ~~After "Not now", the Circle question comes back on every later load of profile files in the same tab: remember "Not now" for the tab, in memory only~~ Done in B0 | PR #44 review round 1 | B0 |
| ~~When loaded files name more than one Circle, say so in the question (for example "1 file was shared with Ops")~~ Done in B0 | PR #44 review round 1 | B0 |
| ~~The Circle question could also fill "Your team" when every offered profile has the same team~~ Done in B0: Mohamed said yes (decision 136) | PR #44 review round 1 | B0 |
| ~~Organisation and enterprise 28-day reports list `chat` and `vscode_agent` under `totals_by_feature` since 6 Nov 2026; older periods have only the original seven. Any reader of those reports accepts both shapes and treats a missing feature as not reported, never 0; neither counts toward a phase (ADR-0047). Compare phases with the export, not with GitHub's dashboard, which counts everyone active at any point in the 28 days~~ Done in A0b-2 | PR #48 thread (9 Dec) | A0b-2 |
| ~~Check GitHub's "Chat-first users" (active, no phase-qualifying feature on 2 days; still `No Cohort` in the API) against the GitHub mapping from A0a "No cohort -> 0 (chat-only users -> 1)"~~ Done in A0b-2 | PR #48 review round 1 | A0b-2 |
| ~~`/me` learning card: L1 "When AI writes code I don't understand, I ask it to explain before I keep it", shown, never scored (spec section 7)~~ Done in B1b | B1a | B1b |
| ~~Record D-09 (decision 167) in an ADR: ADR-0043 still lists it as open; a new ADR, or Mohamed approves the line as a wording-only edit (ADR-0034)~~ Done in B1b | PR #52 review round 1 | B1b |
| ~~`/project` "Try the demo" opens the Team board, which shows teams, not a project: picture a project in the demo~~ Done in B4: the demo has two projects | PR #46 review round 6 | B4 |
| ~~Write the `/me` identity rule (with a team's file, `/me` reads usage only for the IDs in your own profile) into an ADR (Mohamed chose it, decision 175), so B2 and B4 follow the same rule; also say that a profile made in the tab while a team's file is loaded has no handle (PR #54 round 2)~~ Done in B4: ADR-0054 | PR #54 review round 1 | B2 / B4 |
| ~~Value stories hold free text (title, problem, evidence) and travel in the team pack: leave them out, or ask first, when B3b sends packs outside the Circle (with the free-text row for survey answers) | PR #64 review round 1 | Done in B3b: left out of the copy to send on (decision 206)~~ |
| ~~Delivery rows in the team pack, so a lead who sends the pack on sends the review and PR size numbers with it (they are team-week counts with no names) | O1 | Done in B3b: in both packs, read back with the delivery file's checks~~ |
| ~~`/project`: merged PRs per person a week (OUT-01) from the delivery file's `prs_merged` when there is no GitHub repository report (Azure Repos), with its own starting point | PR #60 (decision 197) | Done in B3b: `deliveryOutput` in `project.ts`, first 4 weeks as the starting point~~ |
| ~~Survey rows include free-text answers (`win`, `pain`): when B3 sends rows outside the Circle (codes, CSV), leave free text out or ask first | PR #50 review round 1 | Done in B3b: `win` and `pain` left out of the copy to send on and the CSV (decision 206)~~ |
| ~~Team packs still carry costs while "Costs per team" is off: leave them out (ADR-0040) | PR #27 review | Done in B3b: `teamPack` checks the switch~~ |
| ~~Codes for what leaves the Circle: build them into CSV exports and team packs sent on, with test AT-11 (ADR-0045). A0a made the secret and `personCode`; B3 uses them (decision 146) | PR #43 review round 1 | Done in B3b: `send-on.ts`, AT-11 in `send-on.test.ts` and `e2e/lead-sharing-journey.spec.ts`~~ |
| ~~A secret made on this page and saved in a pack gives way silently to a loaded pack with another secret; the earlier download then keeps a secret the page no longer uses. Tell the lead, or ask, before B3 sends codes out | PR #47 review round 2 | Done in B3b: the lead is told when a secret already used in a saved file gives way~~ |
| ~~`/project`: credits in money (credits × the credit price) once a project has a price; today the tile shows AI credits only, behind "Costs per team" | B4, decision 188 | Done in B3b: at the one credit price typed on Investment~~ |
| ~~Team packs sent on outside the Circle must leave project rosters out (they hold typed work emails), with the codes step | PR #60 review round 1 | Done in B3b: project rosters are empty in the copy~~ |
| ~~`/me` empty has four file buttons and two green buttons; after answering, nine choices at the bottom; "Load my files" moves and changes style between states | Q2 (F3) | Done in U1: one "Your files" card, one green button per screen~~ |
| ~~An invite always sets "Costs per team" from its `cost=1` flag: a lead who opens their own older link (made before B3b, without the flag) switches cost off without being told. Keep the current value when the invite names the Circle already saved, or say so | PR #65 review round 1 | Done in B3c: invites always say `cost=1` or `cost=0`; a link without it keeps the saved value for the same Circle~~ |
| ~~Cost view quick start: pick an average developer cost from a few bands when no hourly cost is typed, as GitHub does; it fills the hourly cost that ROI and break-even already use, no new KPI. After D-04; the chosen band shown and labelled Estimated, never prefilled silently (ADR-0004) | GitHub impact dashboard check (9 Dec) | Done in B3c: four yearly bands above the teams on Investment (decision 213)~~ |
| ~~Share the `/me` result and stage with your lead: a consent tick each time a profile file or team pack carries them (spec section 7) | B1a | Done in B3c: a tick in the profile file dialog, counts on `/team` (decision 214)~~ |
| ~~`/team` next step card: "the tip … in Profile & tips" names an old tab without a link~~ | Q2 (F24) | Done in B5a PR 2: the card links Your tips on Where am I with AI? |
| ~~While "More questions" is open on `/me`, its "Save my answers" is a second green button beside the result's next step. Fold the result's buttons while the form is open, or show the form on its own like the six questions~~ | B5a PR 1 | Done in B5a PR 2: the form shows on its own while open (decision 222) |
| ~~"More questions" on `/me` saves with any answer: decide whether it should ask for the five questions for everyone first, once PR 2 reworks the buttons~~ | PR #75 review round 1 | Decided in B5a PR 2: it keeps saving with any answer (decision 222) |
| ~~One place for developers: B5 joins Profile & tips (growth plan tips, AI Fluency detail, tip ticks) and the full self-assessment into `/me`, so there are no two apps side by side. Until then `/me` links to both (Mohamed chose links for now, decision 180)~~ | Mohamed (9 Dec) | Done in B5a (PR #75 and PR 2) |
| ~~`/team` and `/value`: count EXP-02 (safe to experiment), EXP-03 (AI management time) and EXP-04 (protected learning time) from the "More questions" answers in team packs, from 5 people | B5a PR 1 | Done in B5b on `/team` ("How people find it"); `/value` shows EXP-01 with the return, and the spec gives it no other EXP tile~~ |
| ~~Team views of the "More questions": enforce in code that EXP-02 to EXP-04 show only as counts from 5 people and that people's words (win, pain) show without a name, with a test; then the card can say so | PR #75 review round 1 | Done in B5b: `src/data/team-answers.ts` with tests; the cards say so~~ |
| ~~Apply "One hero per board" (DESIGN.md, Layout) to `/team` when it is next touched (`/project` has it since B4, `/value` since B3a) | PR #57 review round 1 | Done: `/team` has one hero, the phases card~~ |
| ~~A cost band picked with no currency label reads "120,000 a year" with no currency: ask for the label when a band is picked | PR #74 review round 1 | Done in B5b PR 2: the band buttons wait for a currency label, and say so~~ |
| ~~`/explore`'s Team board and Investment still say "Change in Settings" as plain text (`board.tsx`, `investment.tsx`); the boards link it since Q2 (F15) | PR #70 review round 1 | Done in B5b PR 2: both tabs are gone, and `/team` links Settings in its note on combined teams~~ |
| ~~Investment (old tab) shows ROI per team with no share of saved time, while `/value` shows no return until the share is set: apply the same rule when B5 joins them, so the old tab never shows a number `/value` refuses | PR #64 review round 1 | Done in B5b PR 2: Investment is gone; the return is only on `/value`~~ |
| ~~Value chain: combine teams under N into one row too, as the board and the Investment chart do, instead of leaving them out (costs per team are summed for the combined row) | A9 (decision 131) | No longer needed: the value chain went with Investment in B5b PR 2; the cost form on `/value` lists combined teams as one~~ |
| ~~Same check for leads: `/team` and the old Team board, Investment and Split metrics do overlapping jobs. List what each board still sends people to the old tabs for, and bring it over or link it from the card that needs it | Mohamed (9 Dec) | Done in B5b: More questions on `/team` (PR 1), costs on `/value` with a team picker (PR 2), Team board and Investment gone; Split metrics moves in B5c~~ |
| ~~A Playwright journey test for leads (`/team`), like `e2e/developer-journey.spec.ts`; fix each dead end or second wording found (project: `e2e/project-lead-journey.spec.ts` since B4, value: `e2e/vp-journey.spec.ts` since B3a) | Mohamed (9 Dec) | Done in B5b PR 1: `e2e/team-lead-journey.spec.ts`~~ |
| ~~B5c Files & data page: keep `/explore`'s default since B5b (Files & data opens first)~~  | PR #80 review round 1 | B5c: done in B5c: "All files" opens first in the side list (decision 227) |
| ~~From a board, "Full self-assessment", "Profile & tips", "Files and data" and "Settings" open `/explore`, where no board is marked in the menu and nothing leads back. Add a "Back to …" link (the board's question) until B5 retires the tabs~~  | Q2 (F2) | not built: B5c removes `/explore` (decision 212): closed in B5c: `/explore` is gone; Files & data and Settings are menu pages with the board links |
| ~~`/explore` is a second start page (Display title, "Assess yourself, about 10 minutes" beside `/me`'s six questions); "Set up a Circle" lives only there and in Settings~~  | Q2 (F17) | B5c: done in B5c: `/explore` and its landing page are gone; "Set up a Circle" is the first card of Settings, in the menu |
| ~~Files and data: page the profiles and delivery data tables at 10 rows (a choice of 20), with a search box above each table (Mohamed, 10 Dec)~~  | Mohamed (10 Dec) | B5c: done in B5c: profiles and usage tables page at 10 rows (or 20) with a search box; delivery data is one line per file, not a table |
| ~~When B5 retires the old tabs, keep "Load my files" sorting by content, and join it with Files and data, which takes usage and profile files too (PR #61 review)~~  | PR #61 review | B5: done in B5c: Files & data takes AI Fluency files too and sends them to your own page; folder loading stays on `/me` only |
| ~~Three demo bars: `DemoBar` on `/team` and `/project`, its own copy on `/value` (left alone while B3c works there) and `/explore`'s. Use `DemoBar` everywhere~~  | `fix/boards-one-look` | B5: done in B5c, every page uses `DemoBar` |
| ~~The one-time leader guide ("Before you read this board", three situations) went with the Team board in B5b PR 2. Decide whether `/team` needs a short first-time note instead (clueless-user rule)~~  | B5b PR 2 | B5c: done in B5c: one "How to read this board" line on `/team`, always shown (no stored flag) |
| ~~The Team board said "Your own answers are left out" when the lead's own profile doesn't count; `/team` doesn't yet. Say it on `/team` when "Count my own answers" is off~~  | B5b PR 2 | B5c: done in B5c: the same line says it when "Count my own answers" is off |
| ~~Dead code after B5b: the Team board's helpers (`levelOf`, pillar scores, `scoreResponse` outside Files & data), `src/data/value-chain.ts` parts only the old charts used, unused `DEF` keys, and the `cvh:leader-check-seen` key (`src/lib/device.test.ts`, lines left in `e2e/`)~~  | B5b PR 2 | B5c: done in B5c: scores, levels, section switches, value-chain lens and voice parts, unused DEF keys and the key removed (floors' voice helpers stay: privacy rules with tests) |
| ~~`/value` cost card: a label per line (seats and credits Solid; training, practice, break-even and the return Estimated when a team uses a cost band) instead of the whole card turning Estimated~~  | PR #74 review round 1 | B5c: done in B5c (decision 228): How sure on each number |
| ~~Check whether `ConfidenceBadge` (`shared.tsx`) is still needed beside `HowSure` once the old tabs go~~  | PR #73 review round 1 | B5c: closed in B5c: both stay; ConfidenceBadge says a group is small, HowSure says Solid or Estimated |
| ~~Code with no screen left after B5a PR 2: `FluencyDetail` (`fluency-view.tsx`), the pillar-score helpers only old views read, `#sec-` anchors in `anchor.ts`. Remove them as B5b and B5c retire the views~~  | B5a PR 2 | B5c: done in B5c (`#sec-` anchors in PR #82) |
