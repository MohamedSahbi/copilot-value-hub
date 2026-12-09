# Plan

Last updated: 2026-12-09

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

## Boards (agreed 8 Dec 2026)

The next stage replaces the seven tabs with four boards built from the 28 KPIs (ADR-0035 to ADR-0043, spec `docs/specs/boards-and-kpis.md`, decisions 101–127). One PR per step. Each stage starts when the one above is merged; B1, B2 and B4 can run in parallel once B0 and A0 are merged, and B3 needs O1 for its outcome tiles. Polish on screens that `/explore` will drop is not done any more (decision 124).

| Step | What | Depends on | ADRs | Status |
|---|---|---|---|---|
| D0 | Docs into the repo: ADR-0035 to ADR-0043, `metric-definitions.md` Part 3 with the 28 KPIs, the design spec, this plan | Mohamed's plan choice (8 Dec) | all | Done (PR #40) |
| B0 | First visit and Reference: the intent question; routes `/me`, `/team`, `/value`, `/project` (placeholders) and `/explore` (today's tabs); a Reference page with every KPI's definition, formula and references. Its e2e checks focus on first visit (from the Backlog). Also: the PRODUCT.md line, the ADR index marks, "Show every team", the three Circle-question items from PR #44 (decision 136) | D0 | 0036, 0037 | Done (PR #46) |
| A0a | Adapter layer, part 1 (decision 143): one adapter interface and canonical rows for the GitHub usage export; universal phase per tool with the GitHub mapping as versioned data and a count of people where GitHub's phase differs; `Scope` with the baseline in the team pack; the Circle's secret and `personCode` (used in B3, decision 146); V-01 to V-03 answered (decision 144) with a coverage note; the oldest-export note and the panel notes in `definitions.ts` (from the Backlog) | D0 | 0038, 0039, 0042, 0043, 0045 | Done (PR #47) |
| A0b-1 | Adapter layer, part 2, PR 1 (decision 155): one person, many IDs inside a Circle: an optional work email on the Self-assessment and in the profile file, the reports list takes a handle, an email or both per person, matching on either (decision 157); V-17 answered (decision 154) | A0a | 0045 | Done (PR #49) |
| A0b-2 | Adapter layer, part 2, PR 2: canonical rows for the Fluency export and profiles (`SurveyResponse`); the old tabs' agent days follow ADR-0047; code review from `totals_by_feature` (decision 154); `Map` counters; GitHub's newest cohort names on screen and the "Chat-first users" check (from PR #48); views that still read the per-person usage summary move to canonical rows where a board needs them (none yet: B1 and B2 read the canonical rows; `/explore` stays until B5) | A0b-1 | 0042, 0047 | Done (PR #50) |
| A0c | Claude Code reader (decision 156): an adapter for Claude Code usage, matched by work email. Needs a sample export first (Admin API or OpenTelemetry) | A0b-1; a sample from Mohamed | 0042, 0043, 0045 | |
| B1 | `/me`: quick pass of 6 questions with a provisional quadrant, own phase, change since last time, 1–2 tips; "Sharpen this result"; own credits privately; phase per tool with "How GitHub classifies you", beside the self-assessment, never merged; private phase goal | B0, A0a (A0b-1 for the work email); D-05, D-09 | 0037, 0043 | |
| B2 | `/team`: DEP-01 movement, ADO-01 funnel, ADO-03, OUT-03 with OUT-04 where data exists, EXP-05, playbook cards; optional "show in GitHub's terms". OUT-03, OUT-04 and EXP-05 say which file fills them until O1 and the community file exist; D-06 decided (decision 161) | B0, A0a; D-06 | 0038, 0043, 0044 | In review (`feat/team-board`) |
| B4 | `/project`: project scope (repos + roster), repo-level report adapter, delivery tiles against the project's baseline, credits range as context | B0, A0; D-01 | 0039 | |
| O1 | Outcome import kit: CSV templates and a small `gh` / Azure DevOps script producing team-week delivery rows (no person IDs) | A0; V-04 to V-07; D-03 | 0042 | |
| B3 | `/value`: OUT-01 by phase cohort, OC-01 with OC-02 against baseline, OC-06 value stories, EXP-01; the cost view (the "Costs per team" switch, default off, packs carry no costs while it is off) with break-even and ROI with r; one-page export | B2, O1; V-15, V-16; D-04; r (decision 119) | 0040, 0041 | |
| B5 | Retire `/explore`: the old tabs go, except Files and data and Settings | B1, B3, B4 | 0037 | |

## Source material
- `Copilot_Value_Hub_MVP_Plan.md` v2.5 (6 Dec 2026): starting point only, every decision is being re-discussed
- `GitHub_Copilot_Value_Measurement_Framework.md`: 8 perspectives, guardrails, cadence
- `copilot-value-hub/`: demo built in Microsoft Copilot Cowork (React, Vite, shadcn)

## Backlog
Follow-ups from PR reviews and elsewhere, not yet in a step. Move an item into a step when it is planned.

| Item | From | Suggested step |
|---|---|---|
| ~~The older tabs still count `used_agent` as agent work ("Agent days share", "Features used", agent-days lines in metric-definitions, `src/data/files.ts`); phases now call it chat (ADR-0047). Align them when those views move to canonical rows, and say on the Reference page which each number uses~~ Done in A0b-2 | PR #47 review round 4 | A0b-2 |
| Pairing by hand with an email: `pairable` in Files & data keeps only profiles with a handle, so a usage row named by email can't be paired with an email-only profile (ADR-0045). Allow it when the first reader that names people by email lands | PR #49 review round 1 | A0c |
| Views outside Files & data still find usage by `r.handle` (`profile-view.tsx`, `board.tsx`, `investment.tsx`, `value-chain.ts`): use `personKey(r)` so email-only profiles get their usage once an export names people by email | PR #49 review round 1 | A0b-2/A0c |
| ~~A lead who types a handle and its email on two lines gets two reports, and one profile then counts for both: merge list entries one profile matches, or hint at it~~ Done in B2: a profile that carries both joins the two entries | PR #49 review round 1 | B2 |
| ~~The reports list keeps two people when a later line joins two entries (`ana`, then `ana@example.com`, then `ana ana@example.com`), so one profile counts as 2 of 2 shared: merge them into one~~ Done in A0b-2 | PR #49 review round 3 | A0b-2 |
| Survey rows include free-text answers (`win`, `pain`): when B3 sends rows outside the Circle (codes, CSV), leave free text out or ask first | PR #50 review round 1 | B3 |
| A `totals_by_feature` list without `agent_edit`: should agent days be 0 ("known") or left out ("not reported"), as decision 159 says for code review? Decide when "Agent days share" moves to a board (`/team` doesn't show it) | PR #50 review round 1 | B3 or B5 |
| `tooMany` in Circle setup runs `cleanMembers(text, Infinity)` on every render: fine at 50, slow on a pasted list of thousands. Count unique IDs with a `Set` | PR #49 review round 1 | later |
| ~~Code review signal: GitHub's field reference lists `code_review_active` and `code_review_passive` as `totals_by_feature` values (decision 154). Read them next to the `used_copilot_code_review_*` flags; `totals_by_client` "code_review" stays unused (decision 153)~~ Done in A0b-2 | PR #47 review round 4 | A0b-2 |
| ~~Give e2e its own tsconfig instead of adding the DOM lib to tsconfig.node.json~~ Done in 5a (`tsconfig.e2e.json`) | PR #10 review | 5a |
| ~~Radar chart is aria-hidden with no text alternative~~ Done in 4a: a visually hidden table of the same scores | PR #10 review | 4a |
| ~~`parseCsv` keeps the `'` that `csvCell` adds, so "-2" round-trips as "'-2": decide and test~~ Done in 3a: the guard is removed on read | PR #10 review | 3 |
| ~~Fail e2e on axe "moderate" findings once current ones are fixed~~ Done in 5a: none were left, e2e now fails on moderate | PR #10 review | 5a |
| ~~e2e first-visit test: also close the auto-opened guide and check focus lands on "Before you read this board"~~ Done in step 2 | PR #10 re-review | 2 |
| ~~Run `/impeccable init` with Mohamed to write PRODUCT.md~~ Done in 4b (from a clone of pbakaus/impeccable). `/impeccable document` done in A3 (`DESIGN.md`). Still open: installing Impeccable in the repo from his laptop | Step 2 | after v1 |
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
| Name GoatCounter in the privacy pack when it is written: what is sent, what never is, public site only (ADR-0020, ADR-0024) | PR #25 review | with D-01 |
| ~~`release.yml`: build and test with `contents: read`, upload the archives in a second job with `contents: write`~~ Done in 5b: build job read-only, upload job writes and checks the sums | PR #25 review | 5b |
| ~~A saved Dark theme can flash light before `main.tsx` runs: set it earlier from a small `'self'` script (the CSP allows no inline script)~~ Done in 5b: `public/theme.js` sets it before the app loads | PR #25 review | 5b |
| Team packs still carry costs while "Costs per team" is off: leave them out (ADR-0040) | PR #27 review | B3 |
| ~~"On this page" watches the whole page on every DOM change~~ Dropped: the tab pages go with `/explore` (decision 124) | PR #27 review | dropped |
| ~~The "On this page" corner button can cover the last row's actions or toasts in the bottom-right corner~~ Done: the button moved to the header, top right (decision 88) | PR #27 review | after v1 |
| ~~New panel notes on Investment (usage source per team) and the value chain ("costs off", "none matched") are not in `definitions.ts`~~ Done in A0a | PR #27 review | A0 |
| ~~Add actionlint to CI, so a broken workflow file (like a duplicate key) fails a PR~~ Done in A3 (`actionlint` job in `ci.yml`) | PR #27 review | after v1 |
| ~~`pr-body.ts`: decide whether "How to test" needs a numbered step~~ Done: a step is any line besides "Test data:", numbered or not; a "Test data:" line alone fails | PR #33 review | CI/docs PR |
| Make "PR body / how-to-test" and "CI / actionlint" required checks in branch protection (owner setting) | PR #33 review | Mohamed |
| ~~`pr-body.ts` edge cases: colon outside the bold, `<reason>` in backticks, a bare `###` line~~ Done: all three handled, with unit tests | PR #33 review | CI/docs PR |
| ~~DESIGN.md status tints: dark `-200` text, amber and red borders on notes, wrong answers~~ Done: the Status tints line describes amber, red and green as used | PR #33 review | CI/docs PR |
| ~~With three or more currency labels, the warning points to the Currency label on Investment, which is hidden while "Costs per team" is off; word it for both states. Add an e2e for the three-label path~~ Done in A4 | PR #27 re-review | after v1 |
| ~~The three-label currency warning shows before the load is committed: show it only once the load succeeds~~ Done in A4 | PR #27 re-review | after v1 |
| ~~Team packs and the CSV export include the demo's invented people while the demo is on: leave them out, or warn~~ Done in A2: left out, and Files & data says so | PR #28 review | A2 |
| ~~First visit: check focus lands inside whatever opens first (today the leader guide after "Try the demo")~~ Done in B0: a new page focuses its heading unless it placed focus itself; the guide keeps focus after "Try the demo" (`e2e/first-visit.spec.ts`) | PR #28 review | B0 |
| ~~A currency label set to EUR by hand before the demo, with no costs typed, is cleared on leaving the demo: remember where the label came from instead of comparing it with "EUR"~~ Done in A4 | PR #30 review | after v1 |
| ~~A pack in another currency loaded during the demo relabels the demo teams' invented EUR numbers until the demo is left: show demo costs only while the label is still theirs~~ Done in A4 | PR #30 re-review | after v1 |
| Move `HEADER_SLOT` from `app-shell.tsx` to `src/lib/` if more pages put controls in the header. B0's pages and `/team` don't use the header, so it stays | PR #31 review | B1, B3 or B4, if a board uses the header |
| ~~Phones still scroll Score by team sideways~~ Dropped: Score by team goes with `/explore` (decision 124); boards never scroll sideways | PR #31 review | dropped |
| ~~Whichever of PR #30 and PR #31 merges second: check decisions 87-89 are in order and the plan rows show the real status~~ Done in PR #31: 87-89 in order, A1, A1b and A2 rows up to date | PR #31 review | A1b |
| ~~The "no profile here" checks can disagree: Investment uses counted records, the load message uses all records, so a team whose only member is a lead who does not count their own answers gets a wrong Investment note. Use the same records in both, or word the note for that case~~ Dropped: Investment goes with `/explore` (decision 124) | PR #34 review round 4 | dropped |
| ~~The load message names teams with no profile only when a pack replaced their costs; teams whose newer costs were kept, or whose costs were only cleared, are named only on Investment~~ Dropped: Investment goes with `/explore` (decision 124) | PR #34 review round 4 | dropped |
| After the release PR is next updated, check its body ends with the "No test data" footer and "PR body / how-to-test" passes | PR #37 review | after v1 |
| What's new: a feature added and reverted in one release shows only as Added (the revert has no PR link and is taken for a duplicate). Never de-duplicate Reverts entries, or match by words only against BREAKING CHANGES notes | PR #38 review round 4 | after v1 |
| "Files loaded in this tab" leaves out Profile & tips › Open your profile file and the AI Fluency file attached on the Self-assessment. Add them if people ask | Step A8 | after v1 |
| "Files loaded in this tab" says "costs" even when every team kept newer costs already on the page; say "costs (newer ones kept)" to match the load message | PR #39 review | after v1 |
| Plan and backlog data for projects from Azure DevOps and Jira (milestones, due dates, items) to track schedule; delivered in small steps after the boards | Decision 114 | after B4, O1 |
| Self-hosted edition: company storage, scheduled connector jobs, sign-in; its egress ADR ("no egress outside the deployment", server-side salt). Parked; ADR-0042 keeps it cheap | Decision 113 | after A0 |
| Opt-in local telemetry for exact per-repo credits (Measured, with coverage %) | ADR-0039 | after B4, D-01 |
| Value-stream bottleneck view and review load (OUT-05) | KPI review | after O1 |
| Experiment log with stop or scale rules | KPI review | after B2 |
| Learning-phase marker on trend charts | KPI review | after A0 baselines |
| Stale-use nudges beyond ADO-03 | KPI review | after B1 |
| Community metrics input for EXP-05 (manual CSV) | KPI review | after B2 |
| `/team`: "Small teams combined" has a baseline only when every team in it has one, and a team gets one only at N people, so that row shows levels only. Decide whether small teams keep a baseline for the combined row (a team pack would then hold a small team's numbers) | B2 | after B2 |
| `/team`: the funnel's base is the team's profiles; with a seat export (V-04) it becomes seats, as ADO-01 says, and people on the reports list with no profile count too | B2 | O1 or B3 |
| `/team`: DEP-01 per tool, side by side, once a second tool has an adapter (A0c). Today it says "tools: GitHub Copilot" | B2 | A0c |
| `/team`: a baseline column in "Show in GitHub's terms" (GitHub's labels at the baseline), once a baseline keeps those labels | PR #51 review round 1 | after B2 |
| `/team`: the funnel says "with access" but counts profiles, not seats: reword it, or leave it until the seat export (V-04), with the seats row above | PR #51 review round 1 | O1 or B3 |
| Junior track and short senior version of the self-assessment | KPI review | after D-05 |
| Department view with the SEI/Accenture maturity level (optional; full model not checked, V-09) | KPI review | after B3 |
| Second AI tool adapter: generic CSV first, then one native, with its phase mapping, per-tool distributions side by side, a combined view by reach, the median rule (V-12 to V-14) | KPI review, ADR-0043 | after A0 |
| Model-routing what-if, inside the cost view only | KPI review | after B3 |
| Agent-fleet observability, once the exports offer it | KPI review | later |
| PR complexity score to normalise PRs (LLM judge), no agreed method yet | KPI review | after O1 |
| ~~PRODUCT.md positioning line "A value and progress board, never a spend or punishment board" once ADR-0035 is accepted~~ Done in B0 | ADR-0035 | B0 |
| ~~When ADR-0036 and ADR-0037 are accepted, set ADR-0029 and ADR-0002 to "amended by" in the ADR index~~ Done in B0 | PR #40 review | B0 |
| ~~List the open owner decision r (decision 119; matching people, D-02 and D-08 were decided 8 Dec) under "Open, to be decided later" in `docs/adr/README.md`~~ Done in A0a | PR #40 review | before A0 |
| ~~When ADR-0044 is accepted, mark ADR-0032 "defaults and small-team display superseded by ADR-0044" in the ADR index~~ Done in A9 | PR #40 review round 2 | A9 |
| ~~When a Circle's creator lowers the minimum team size below what a member agreed to, show the lead a note~~ Done in A9: the higher number a member agreed to applies while their answers are loaded, and Settings says so (decision 130) | PR #40 review round 3 | A9 |
| ~~"Small teams combined" row: pick a label for when a team at or above N joins it~~ Done in A9: same label with its counts (decision 128) | PR #40 review round 4 | A9 |
| ~~"Small teams combined" row: comments and the Team filter~~ Done in A9: comments show, signed "Small teams combined" with no team or role; the row can't be picked in the Team filter (decision 129) | PR #40 review round 4 | A9 |
| ~~A9 acceptance test: the whole Circle together under N shows only the empty state~~ Done in A9 (`e2e/data-rules.spec.ts`, `test-data/small-teams/`) | PR #40 review round 5 | A9 |
| Codes for what leaves the Circle: build them into CSV exports and team packs sent on, with test AT-11 (ADR-0045). A0a made the secret and `personCode`; B3 uses them (decision 146) | PR #43 review round 1 | B3 |
| `pr-body.ts`: give `NO_TEST_DATA` and the empty-item patterns one shared list-marker prefix (`+`, `1.`, `1)`, checkboxes), so `1. No test data: <reason>` or an empty `1. [ ]` no longer counts as a step | PR #41 review round 2 | later |
| DESIGN.md: describe the Investment quadrant pills (pale fill, dark `-100` text) and the green "done" mark on the Self-assessment, or point to them as a fill pattern like Score levels | PR #41 review round 2 | later |
| Value chain: combine teams under N into one row too, as the board and the Investment chart do, instead of leaving them out (costs per team are summed for the combined row) | A9 (decision 131) | B3 |
| A Department filter leaves out people whose team is in the "Small teams combined" row with teams from other departments; the board says so. Decide if boards need more than that (`/team` has no Department filter) | A9 | B3 |
| ~~Counters keyed by file text (`unknownLabels` in `phases.ts`, `Warnings` in `canonical.ts`): use a `Map` or `Object.create(null)`, so labels like `constructor` or `__proto__` count correctly~~ Done in A0b-2 | PR #47 review round 1 | A0b-2 |
| Show the adapter warnings that are logged but not shown ("no completion signal on some days", "no code review signal on some days") in "Files loaded in this tab", in plain words, once boards rely on them (AT-01) | PR #47 review round 1 | B1, or a small PR after it |
| Owner spot-check: the adapter's list of known GitHub fields and the sources in spec section 4 against the live pages; re-check `phase-mappings.json` when GitHub changes its phases (add a new set, never edit one) | PR #47 review round 1 | Mohamed |
| ~~A baseline from one load holding two exports (October and November together) uses the latest 28 days: decide whether it should use the earliest (ADR-0038 "first import")~~ Done in B2: the first 28 days, or the latest when too few people are in them (decision 162) | PR #47 review round 1 | B2 |
| A secret made on this page and saved in a pack gives way silently to a loaded pack with another secret; the earlier download then keeps a secret the page no longer uses. Tell the lead, or ask, before B3 sends codes out | PR #47 review round 2 | B3 |
| A team really named "Small teams combined" collides with the combined row (and the Investment row key `r.team`): key rows by `unit.key` and reserve or suffix that name (`/team` keys its rows by `unit.key` since B2; Investment doesn't yet) | PR #42 review round 1 | B3 |
| ~~Settings with N = 1 reads "Hide teams with fewer than 1 person": say "Show every team" for 1, as the option does~~ Done in B0 | PR #42 review round 2 | B0 |
| ~~After "Not now", the Circle question comes back on every later load of profile files in the same tab: remember "Not now" for the tab, in memory only~~ Done in B0 | PR #44 review round 1 | B0 |
| ~~When loaded files name more than one Circle, say so in the question (for example "1 file was shared with Ops")~~ Done in B0 | PR #44 review round 1 | B0 |
| ~~The Circle question could also fill "Your team" when every offered profile has the same team~~ Done in B0: Mohamed said yes (decision 136) | PR #44 review round 1 | B0 |
| Reference ships the whole `metric-definitions.md` (Parts 1 to 3, about 46 KB) in its chunk: cut it to Part 3 at build time | PR #46 review round 1 | later |
| The Reference page leaves out the break-even "Detail" table, which holds "no ROI until r is set": put that rule in Part 3 in plain words | PR #46 review round 1 | B3 |
| `HubProvider` rebuilds its value on every navigation: memoise it if the boards re-render heavily (`/team` memoises its own numbers) | PR #46 review round 1 | B1, B3 |
| Boards decide "empty" by "nothing loaded": with only costs loaded the Team board tab still opens empty, as does Investment with one self-assessment. Each board says which file fills each tile (`/team` does since B2) | PR #46 review round 5 | B3 |
| `/project` "Try the demo" opens the Team board, which shows teams, not a project: picture a project in the demo | PR #46 review round 6 | B4 |
| Put decision 141 ("never a bare number or label without its context") in DESIGN.md's do's and don'ts, so every board review checks it | PR #46 review round 8 | B1 |
| The guide's phone-fit test checks 375x667 only: add 320x568 if the text grows again | PR #46 review round 8 | later |
| Link to GitHub's Copilot impact dashboard beside our organisation-level DEP-01 and OUT-01 by cohort, as the vendor view; ours stay on the five phases against baseline. If ours turn out far from GitHub's, fix the number or drop ours and refer to GitHub's dashboard (Mohamed, 9 Dec) (`docs/research/github-copilot-impact-dashboard.md`) | GitHub impact dashboard check (9 Dec) | B3 |
| Reference page: say why our phase counts can differ from GitHub's dashboard (it counts everyone active in the 28 days; the export doesn't) | GitHub impact dashboard check (9 Dec) | B1 |
| Cost view quick start: pick an average developer cost from a few bands when no hourly cost is typed, as GitHub does; it fills the hourly cost that ROI and break-even already use, no new KPI. After D-04; the chosen band shown and labelled Estimated, never prefilled silently (ADR-0004) | GitHub impact dashboard check (9 Dec) | B3 |
| Tips: curate and back up every tip with its exact source link and the date it was checked (today most say only "GitHub Docs" and a search). Add GitHub's recommendations, labelled "From GitHub", in our words with a link, next to ours. On 9 Dec the dashboard shows three, all admin switches: Copilot CLI, cloud agent, code review. Developer tips for all three exist already (`cli-terminal`, `delegate-issue`, `review-first-pass`), so they become playbook cards for leads ("turn it on for your org") linking the matching tip; its team rollout guide feeds the team playbook cards (usage stays diagnostic, never a target) | Mohamed (9 Dec) | B1, B2 |
| ~~Organisation and enterprise 28-day reports list `chat` and `vscode_agent` under `totals_by_feature` since 6 Nov 2026; older periods have only the original seven. Any reader of those reports accepts both shapes and treats a missing feature as not reported, never 0; neither counts toward a phase (ADR-0047). Compare phases with the export, not with GitHub's dashboard, which counts everyone active at any point in the 28 days~~ Done in A0b-2 | PR #48 thread (9 Dec) | A0b-2 |
| ~~Check GitHub's "Chat-first users" (active, no phase-qualifying feature on 2 days; still `No Cohort` in the API) against the GitHub mapping from A0a "No cohort -> 0 (chat-only users -> 1)"~~ Done in A0b-2 | PR #48 review round 1 | A0b-2 |
| README "Docs" list: add `docs/research/` once a second research note exists | PR #48 review round 1 | later |
| GitHub's phases on screen use the newest dashboard names: Chat-first users, Phase 1 · Code-first, Phase 2 · Agent-first, Phase 3 · Multi-agent. The export's raw label ("No Cohort", "Phase 1") stays in the data; "Chat-first users" only for No Cohort people with some Copilot use, people with none get no GitHub label. Our five phase names stay the same (Mohamed, 9 Dec) | Mohamed (9 Dec) | B1, B2 (`githubCohortName` in `phase-mappings.ts` since A0b-2) |
