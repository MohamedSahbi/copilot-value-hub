# Plan

Last updated: 2026-12-11 (Q2 fix-now and first U2 part). Finished steps and closed Backlog items are in [plan-done.md](plan-done.md).

## Boards (agreed 8 Dec 2026)

The next stage replaces the seven tabs with four boards built from the 28 KPIs (ADR-0035 to ADR-0043, spec `docs/specs/boards-and-kpis.md`, decisions 101–127). One PR per step. Each stage starts when the one above is merged; B1, B2 and B4 can run in parallel once B0 and A0 are merged, and B3 needs O1 for its outcome tiles. Polish on screens that `/explore` will drop is not done any more (decision 124).

| Step | What | Depends on | ADRs | Status |
|---|---|---|---|---|
| D0 | Docs into the repo: ADR-0035 to ADR-0043, `metric-definitions.md` Part 3 with the 28 KPIs, the design spec, this plan | Mohamed's plan choice (8 Dec) | all | Done (PR #40) |
| B0 | First visit and Reference: the intent question; routes `/me`, `/team`, `/value`, `/project` (placeholders) and `/explore` (today's tabs); a Reference page with every KPI's definition, formula and references. Its e2e checks focus on first visit (from the Backlog). Also: the PRODUCT.md line, the ADR index marks, "Show every team", the three Circle-question items from PR #44 (decision 136) | D0 | 0036, 0037 | Done (PR #46) |
| A0a | Adapter layer, part 1 (decision 143): one adapter interface and canonical rows for the GitHub usage export; universal phase per tool with the GitHub mapping as versioned data and a count of people where GitHub's phase differs; `Scope` with the baseline in the team pack; the Circle's secret and `personCode` (used in B3, decision 146); V-01 to V-03 answered (decision 144) with a coverage note; the oldest-export note and the panel notes in `definitions.ts` (from the Backlog) | D0 | 0038, 0039, 0042, 0043, 0045 | Done (PR #47) |
| A0b-1 | Adapter layer, part 2, PR 1 (decision 155): one person, many IDs inside a Circle: an optional work email on the Self-assessment and in the profile file, the reports list takes a handle, an email or both per person, matching on either (decision 157); V-17 answered (decision 154) | A0a | 0045 | Done (PR #49) |
| A0c | Claude Code reader (decision 156): an adapter for Claude Code usage, matched by work email. Needs a sample export first (Admin API or OpenTelemetry) | A0b-1; a sample from Mohamed | 0042, 0043, 0045 | |
| B3b | Sharing rules for what leaves the Circle (decisions 202, 205, 206): "Save team pack" asks who the file is for; a copy to send on and the CSV export carry codes (ADR-0045, AT-11), no secret, list of reports, project rosters or typed text; packs carry no costs while "Costs per team" is off; members told "Your lead can see cost for this team" through the invite; delivery rows in both packs; `/project` credits in money and OUT-01 from the delivery file | B3a | 0040, 0045 | In review (`feat/value-sharing-rules`) |
| B3c | Cost quick start (developer cost bands, labelled Estimated, never prefilled) and sharing the `/me` result with the lead (a consent tick each time), split from B3b (decision 207). Mockups first | B3b | 0004, 0040 | |
| B5 | Retire `/explore`: the old tabs go, except Files and data and Settings. Split in three for the beta: B5a, B5b, B5c (decision 212) | B1, B3, B4 | 0037 | See First beta |

## Quality (agreed 10 Dec 2026)

Mohamed chose the lean QA pack and a UX review, before B3c. No Selenium: Playwright already runs Chromium, Firefox and WebKit. Screenshot comparison waits until the boards settle after B5.

| Step | What | Depends on | ADRs | Status |
|---|---|---|---|---|
| Q1 | QA checks: the journeys and smoke tests also run on WebKit (Safari's engine), Firefox and a phone size; one shared accessibility check (axe) on every board, light and dark; CI fails on flaky tests and uploads the Playwright report and traces when it fails; a coverage report for unit tests | | 0026 | Done (PR #68) |
| Q2 | UX review: walk each board (`/`, `/me`, `/team`, `/value`, `/project`, Reference, What's new) as a first-time user against `DESIGN.md` and `PRODUCT.md`, with screenshots; findings go to the Backlog with a suggested step | Q1 | | Done (PR #69) |
| U1 | `/me` file loading (Q2, F3): one card that names every file `/me` takes and loads them at once, per-card buttons become "Add another", one green button per screen. Options as pictures first | Q2 | 0055 | |
| U2 | One name, one look (Q2): the Backlog rows marked U2. First part done with the Q2 fix-now items (`fix/q2-ux-findings`): F6, F7, F8, F13, F14 (except `/me`'s "Load my files", which U1 changes) and F15. Next: the rest, in one PR: the positive quick question, the shared hero style, KPI codes in words, one confidence pattern, plain words on Reference, column widths, `/me`'s two phase numbers, no card with nothing to show. Options as pictures first where the look changes | Q2 | 0037, 0038 | In progress |

## First beta (agreed 11 Dec 2026)

Mohamed wants a first beta where every board works together, so people can be invited to test it (decision 212). One PR per step (micro commits, about 400 changed lines). Steps run in this order; U2 can run beside B3c because it leaves `/me` alone. Version stays below 1.0: patch bumps, unless Mohamed adds `Release-As: 0.2.0` when the beta ships.

| Step | What | Depends on | ADRs | Status |
|---|---|---|---|---|
| U1 | `/me` file loading (row in Quality) | Q2 | 0055 | In progress (`feat/me-file-loading`) |
| B3c | Cost quick start and sharing the `/me` result with your lead, plus the invite cost-flag row from PR #65 (row in Boards). Mockups can start before U1 merges; the build starts after it | U1, B3b | 0004, 0040 | |
| U2 | The rest of one name, one look (row in Quality), without the `/me` items (F4, F20, F23, `/me`'s part of F9: they go with B5a). Also F10 (the `/team` demo opens on a team with a next step) and F21 (the "Loaded …" message) | Q2 | 0037, 0038 | |
| B5a | One place for developers: Profile & tips and the full self-assessment join `/me` (growth plan tips, AI Fluency detail, tip ticks), with the U2 `/me` items. Decide first whether the 42 old questions stay as "more questions" that reuse the `/me` answers, or go (Backlog row "Two question sets") | B3c, U2 | 0016, 0037 | |
| B5b | One place for leads: `/team` takes what the old Team board, Investment and Split metrics still do; the same ROI rule as `/value`; value chain with small teams combined; "One hero per board" on `/team`; a lead journey test (`e2e/team-lead-journey.spec.ts`) | B3c, U2 | 0037, 0038, 0040 | |
| B5c | Retire `/explore`: Files & data and Settings become their own pages with the board menu; Files & data pages its tables at 10 rows (a choice of 20) with a search box, and takes the files "Load my files" sorts; "Set up a Circle" easy to find. A frozen copy of the last release before B5c stays at `/copilot-value-hub/classic/` for comparison: the Pages workflow builds that pinned tag once more, it is not in the menu, What's new and the tester guide link it as "the old version", and it is removed after the beta feedback | B5a, B5b | 0007, 0037 | |
| BETA | Beta kit: a Beta label, a "Give feedback" link (the repo is private, so testers can't open issues), a one-page tester guide (demo first, then your own files), a fresh walk through every board as in Q2; then the release | B5c | 0024, 0028 | |

Not in the beta (decision 212): the Claude Code reader (A0c), "Share of PRs merged without a review" on `/team`, OUT-01 by GitHub's phases on `/value`, more delivery kit fields, a team picker on `/value`, the privacy pack, the self-hosted edition, the major Dependabot updates (TypeScript 7, ESLint 10), and the other Backlog rows not named above. The "Back to …" links on `/explore` (F2) are not built, because B5c removes those pages.

## Source material
- `Copilot_Value_Hub_MVP_Plan.md` v2.5 (6 Dec 2026): starting point only, every decision is being re-discussed
- `GitHub_Copilot_Value_Measurement_Framework.md`: 8 perspectives, guardrails, cadence
- `copilot-value-hub/`: demo built in Microsoft Copilot Cowork (React, Vite, shadcn)

## Backlog
Follow-ups from PR reviews and elsewhere, not yet in a step. Move an item into a step when it is planned.

| Item | From | Suggested step |
|---|---|---|
| `/explore`'s Team board and Investment still say "Change in Settings" as plain text (`board.tsx`, `investment.tsx`); the boards link it since Q2 (F15) | PR #70 review round 1 | B5 |
| ADR-0037 and ADR-0055 still say "Files and data"; the app says "Files & data" since Q2 (F13). A wording-only edit, with the owner's OK and a decision-log line (ADR-0034) | PR #70 review round 1 | with the next ADR change |
| Accessibility check in Firefox: axe crashes Firefox's page in CI on boards with data (11 Dec, Playwright 1.65), so `e2e/a11y.ts` skips it there. Try again after each Playwright update and remove the skip when it passes | PR #68 | when Playwright updates |
| From a board, "Full self-assessment", "Profile & tips", "Files and data" and "Settings" open `/explore`, where no board is marked in the menu and nothing leads back. Add a "Back to …" link (the board's question) until B5 retires the tabs | Q2 (F2) | not built: B5c removes `/explore` (decision 212) |
| `/me` empty has four file buttons and two green buttons; after answering, nine choices at the bottom; "Load my files" moves and changes style between states | Q2 (F3) | U1 |
| Quick question 6, "Reviewers rarely send my AI-assisted PRs back for rework", with "Rarely true … Always true" answers is a double negative: word it positively, as a new question bank version (ADR-0016) | Q2 (F4) | B5a |
| `/team`'s hero and its empty "Nothing is loaded yet" card have no Quiet Wash fill, unlike `/me`, `/value` and `/project` | Q2 (F5) | U2 |
| Cards with nothing to show are drawn: `/team` "Reuse and community" (no file fills it yet) and "Ready for a next step: Not enough data"; the demo's AI Fluency card on `/me` holds one line. Leave them out and let the hero name what fills them (`DESIGN.md`) | Q2 (F9) | U2 |
| The `/team` demo opens on a team with no next step ("No signal needs attention right now"), so the board's promise never shows until you switch team | Q2 (F10) | U2 |
| KPI codes (DEP-01, OUT-03 …) are the only words on the links beside card titles: give them visible words, or move them into "How this is calculated" | Q2 (F11) | U2 |
| Confidence shows two ways: badges on cards, "How sure: …" text in the `/value` hero; the PR size tile mixes a card badge and an inline badge. One pattern, written in `DESIGN.md` | Q2 (F12) | U2 |
| `/project` with files loaded elsewhere but no project skips "No project yet" (and its "Try the demo") and shows "Files for this project" before a project exists | Q2 (F16) | U2 |
| `/explore` is a second start page (Display title, "Assess yourself, about 10 minutes" beside `/me`'s six questions); "Set up a Circle" lives only there and in Settings | Q2 (F17) | B5c |
| Reference, "How to read every KPI": plain words for "quality pair", "scope's own baseline", "surface", "matched cohort", "Sessions S1 to S4", `ai_adoption_phase` (in `docs/metric-definitions.md`) | Q2 (F18) | U2 |
| Three column widths: boards 976 px, Start and Reference 848 px, `/explore` 1232 px (at 1280). Choose them on purpose and write them in `DESIGN.md` Layout | Q2 (F19) | U2 |
| `/me` "3 Delegate (phase 3 of 4)" on a 0 to 4 scale, next to GitHub's "Phase 1 · Code-first": two phase numbers in one card. Say "on a scale of 0 to 4" and show GitHub's label without its number | Q2 (F20) | B5a |
| The "Loaded …" message after loading files covers cards and stays when you move to another board | Q2 (F21) | U2 |
| `DESIGN.md` says the demo bar offers "Open the sample profile"; only `/explore`'s does. Update `DESIGN.md` or add it on `/me` | Q2 (F23) | B5a |
| `/team` next step card: "the tip … in Profile & tips" names an old tab without a link | Q2 (F24) | B5b |
| An invite always sets "Costs per team" from its `cost=1` flag: a lead who opens their own older link (made before B3b, without the flag) switches cost off without being told. Keep the current value when the invite names the Circle already saved, or say so | PR #65 review round 1 | B3c |
| `/value` "Export one page": check it really fits one page with a long list of value stories (fold the list, or print the summary only) | PR #64 review round 1 | B5 |
| Investment (old tab) shows ROI per team with no share of saved time, while `/value` shows no return until the share is set: apply the same rule when B5 joins them, so the old tab never shows a number `/value` refuses | PR #64 review round 1 | B5 |
| Demo delivery data: add a week where failed releases rise, so the "more" arrow on `/value` has a picture too | PR #64 review round 1 | if the demo is touched |
| `/value`: OUT-01 split by GitHub's phases (Code-first, Agent-first, Multi-agent) from GitHub's organisation report (`totals_by_ai_adoption_phase`: `total_pull_requests_merged`, `users_in_phase_28d`; checked 10 Dec in GitHub's example schema and changelog, V-16), as an extra line beside the delivery file's number, labelled a correlation and "GitHub phases"; needs an adapter for the organisation report. GitHub repos only, so never the main number (decision 203) | B3a (decision 203) | after B3a |
| Delivery kit: fill `lead_time_hours_median`, `deploys` and `change_failure_rate` (Azure Pipelines, GitHub Actions deployments), so "Time to ship" and "Failed releases" on `/value` fill from real files, not only the demo | B3a | after B3a |
| Files and data: page the profiles and delivery data tables at 10 rows (a choice of 20), with a search box above each table (Mohamed, 10 Dec) | Mohamed (10 Dec) | B5c |
| `/value`: a team picker (or department) next to the every-team view, once VPs ask for it; today the board shows every team together | B3a | if asked |
| Delivery kit: `rework_rate` and `share_new_work` (ADR-0052), with Azure Boards and Jira for work items | O1, V-06 | after O1 |
| Delivery kit, Azure DevOps: count from leaving draft once a documented field gives that time (votes and PR sizes were checked on a real project on 10 Dec, ADR-0050) | O1 | before relying on Azure DevOps review times |
| `/team` "Time to first review, with PR size": show the change against the team's own baseline first (ADR-0038), and adoption beside it so review time is never read as a team score (ADR-0019) | PR #59 review round 1 | B5b |
| Delivery kit: a way to leave out review bots that comment like people in Azure DevOps (for example a list of accounts in the settings file) | O1 | if users ask |
| Your phase is the highest in any tool (ADR-0043): one cloud agent run can make you Delegate. With the per-tool list on `/me` this shows more; look at a minimum number of days per phase if people find it flatters (Mohamed agreed, 10 Dec) | decision 200 | after A0c |
| When B5 retires the old tabs, keep "Load my files" sorting by content, and join it with Files and data, which takes usage and profile files too (PR #61 review) | PR #61 review | B5 |
| Pin the AI Fluency command's package version in the kit's script, when the kit moves to `gh skill install` (PR #61 review) | PR #61 review | with the skills repo |
| Load a whole folder sorted by content in Files and data too, only if users ask (PR #61 review) | PR #61 review | if users ask |
| Kit skill: three or more test prompts (delivery file, gather my files, one that should not pick the skill), run in Copilot and Claude Code, so a change to the description or steps is checked (Agent Skills guides) | Mohamed (10 Dec), PR #61 | with the skills repo |
| Install the kit's skills with one command: a public skills repo (Mohamed creates it) that `gh skill install <owner>/<repo> copilot-value-hub --scope user` reads (Copilot; `--agent claude-code` for Claude Code), and that doubles as a Claude Code plugin marketplace; published from this repo so the two never drift; O2's skill goes there too. Then the team board shows that one command instead of the zip (decision 196) | Mohamed (10 Dec), O1 | when the repo exists |
| `/team`: "Share of PRs merged without a review" (by someone other than the author). The script already counts these per run; add a `prs_unreviewed` column to the delivery file and a line on the review tile, so a team sees it next to review times (25 of 43 on a real Azure DevOps run) | Mohamed (10 Dec), O1 | after O1 |
| Pairing by hand with an email: `pairable` in Files & data keeps only profiles with a handle, so a usage row named by email can't be paired with an email-only profile (ADR-0045). Allow it when the first reader that names people by email lands | PR #49 review round 1 | A0c |
| Views outside Files & data still find usage by `r.handle` (`profile-view.tsx`, `board.tsx`, `investment.tsx`, `value-chain.ts`): use `personKey(r)` so email-only profiles get their usage once an export names people by email | PR #49 review round 1 | A0b-2/A0c |
| A `totals_by_feature` list without `agent_edit`: should agent days be 0 ("known") or left out ("not reported"), as decision 159 says for code review? Decide when "Agent days share" moves to a board (`/team` doesn't show it) | PR #50 review round 1 | B5 |
| `tooMany` in Circle setup runs `cleanMembers(text, Infinity)` on every render: fine at 50, slow on a pasted list of thousands. Count unique IDs with a `Set` | PR #49 review round 1 | later |
| Name GoatCounter in the privacy pack when it is written: what is sent, what never is, public site only (ADR-0020, ADR-0024) | PR #25 review | with D-01 |
| Make "PR body / how-to-test" and "CI / actionlint" required checks in branch protection (owner setting) | PR #33 review | Mohamed |
| Move `HEADER_SLOT` from `app-shell.tsx` to `src/lib/` if more pages put controls in the header. B0's pages and `/team` don't use the header, so it stays | PR #31 review | if a board uses the header |
| After the release PR is next updated, check its body ends with the "No test data" footer and "PR body / how-to-test" passes | PR #37 review | after v1 |
| What's new: a feature added and reverted in one release shows only as Added (the revert has no PR link and is taken for a duplicate). Never de-duplicate Reverts entries, or match by words only against BREAKING CHANGES notes | PR #38 review round 4 | after v1 |
| "Files loaded in this tab" leaves out Profile & tips › Open your profile file and the AI Fluency file attached on the Self-assessment. Add them if people ask | Step A8 | after v1 |
| "Files loaded in this tab" says "costs" even when every team kept newer costs already on the page; say "costs (newer ones kept)" to match the load message | PR #39 review | after v1 |
| Plan and backlog data for projects from Azure DevOps and Jira (milestones, due dates, items) to track schedule; delivered in small steps after the boards | Decision 114 | after B4, O1 |
| Self-hosted edition: company storage, scheduled connector jobs, sign-in; its egress ADR ("no egress outside the deployment", server-side salt). Parked; ADR-0042 keeps it cheap | Decision 113 | after A0 |
| Install-once apps for the self-hosted edition: a GitHub App, an Azure DevOps extension and an Atlassian app that fill the same delivery rows as the O1 script (decision 184) | Decision 184 | with the self-hosted edition |
| O1 skill: use MCP servers (Azure DevOps, GitHub, Atlassian) for setup if users ask for it; the script keeps doing the counting (decision 182) | Decision 182 | after O1, if asked |
| Opt-in local telemetry for exact per-repo credits (Measured, with coverage %) | ADR-0039 | after B4, D-01 |
| Value-stream bottleneck view and review load (OUT-05) | KPI review | after O1 |
| Experiment log with stop or scale rules | KPI review | after B2 |
| Learning-phase marker on trend charts | KPI review | after A0 baselines |
| Stale-use nudges beyond ADO-03 | KPI review | after B1 |
| Community metrics input for EXP-05 (manual CSV) | KPI review | after B2 |
| `/team`: "Small teams combined" has a baseline only when every team in it has one, and a team gets one only at N people, so that row shows levels only. Decide whether small teams keep a baseline for the combined row (a team pack would then hold a small team's numbers) | B2 | after B2 |
| `/team`: the funnel's base is the team's profiles; with a seat export (V-04) it becomes seats, as ADO-01 says, and people on the reports list with no profile count too | B2 | with the seat export (V-04) |
| `/team`: DEP-01 per tool, side by side, once a second tool has an adapter (A0c). Today it says "tools: GitHub Copilot" | B2 | A0c |
| `/team`: a baseline column in "Show in GitHub's terms" (GitHub's labels at the baseline), once a baseline keeps those labels | PR #51 review round 1 | after B2 |
| `/team`: the funnel says "with access" but counts profiles, not seats: reword it, or leave it until the seat export (V-04), with the seats row above | PR #51 review round 1 | with the seat export (V-04) |
| `/team`: a real team named like a demo team ("Customer Portal") loaded while the demo is on keeps a baseline that may include demo days after "Leave the demo": recompute it then, or set no baseline from demo days for teams real profiles also name | PR #51 review round 3 | after B2 |
| Junior track and short senior version of the self-assessment | KPI review | after D-05 |
| Department view with the SEI/Accenture maturity level (optional; full model not checked, V-09) | KPI review | after B3 |
| Second AI tool adapter: generic CSV first, then one native, with its phase mapping, per-tool distributions side by side, a combined view by reach, the median rule (V-12 to V-14) | KPI review, ADR-0043 | after A0 |
| Model-routing what-if, inside the cost view only | KPI review | after B3 |
| Agent-fleet observability, once the exports offer it | KPI review | later |
| PR complexity score to normalise PRs (LLM judge), no agreed method yet | KPI review | after O1 |
| `pr-body.ts`: give `NO_TEST_DATA` and the empty-item patterns one shared list-marker prefix (`+`, `1.`, `1)`, checkboxes), so `1. No test data: <reason>` or an empty `1. [ ]` no longer counts as a step | PR #41 review round 2 | later |
| DESIGN.md: describe the Investment quadrant pills (pale fill, dark `-100` text) and the green "done" mark on the Self-assessment, or point to them as a fill pattern like Score levels | PR #41 review round 2 | later |
| Value chain: combine teams under N into one row too, as the board and the Investment chart do, instead of leaving them out (costs per team are summed for the combined row) | A9 (decision 131) | B5b |
| A Department filter leaves out people whose team is in the "Small teams combined" row with teams from other departments; the board says so. Decide if boards need more than that (`/team` has no Department filter) | A9 | B5 |
| Show the adapter warnings that are logged but not shown ("no completion signal on some days", "no code review signal on some days") in "Files loaded in this tab", in plain words, once boards rely on them (AT-01) | PR #47 review round 1 | B1, or a small PR after it |
| Owner spot-check: the adapter's list of known GitHub fields and the sources in spec section 4 against the live pages; re-check `phase-mappings.json` when GitHub changes its phases (add a new set, never edit one) | PR #47 review round 1 | Mohamed |
| A team really named "Small teams combined" collides with the combined row (and the Investment row key `r.team`): key rows by `unit.key` and reserve or suffix that name (`/team` keys its rows by `unit.key` since B2; Investment doesn't yet) | PR #42 review round 1 | B5 |
| Reference ships the whole `metric-definitions.md` (Parts 1 to 3, about 46 KB) in its chunk: cut it to Part 3 at build time | PR #46 review round 1 | later |
| `HubProvider` rebuilds its value on every navigation: memoise it if the boards re-render heavily (`/team` memoises its own numbers) | PR #46 review round 1 | if boards re-render heavily |
| Boards decide "empty" by "nothing loaded": with only costs loaded the Team board tab still opens empty, as does Investment with one self-assessment. Each board says which file fills each tile (`/team` does since B2) | PR #46 review round 5 | B5 |
| Put decision 141 ("never a bare number or label without its context") in DESIGN.md's do's and don'ts, so every board review checks it | PR #46 review round 8 | B1 |
| The guide's phone-fit test checks 375x667 only: add 320x568 if the text grows again | PR #46 review round 8 | later |
| Link to GitHub's Copilot impact dashboard beside our organisation-level DEP-01 and OUT-01 by cohort, as the vendor view; ours stay on the five phases against baseline. If ours turn out far from GitHub's, fix the number or drop ours and refer to GitHub's dashboard (Mohamed, 9 Dec) (`docs/research/github-copilot-impact-dashboard.md`) | GitHub impact dashboard check (9 Dec) | with the GitHub phase split (after B3a) |
| Reference page: say why our phase counts can differ from GitHub's dashboard (it counts everyone active in the 28 days; the export doesn't) | GitHub impact dashboard check (9 Dec) | B1 |
| Cost view quick start: pick an average developer cost from a few bands when no hourly cost is typed, as GitHub does; it fills the hourly cost that ROI and break-even already use, no new KPI. After D-04; the chosen band shown and labelled Estimated, never prefilled silently (ADR-0004) | GitHub impact dashboard check (9 Dec) | B3c |
| Tips: curate and back up every tip with its exact source link and the date it was checked (today most say only "GitHub Docs" and a search). Add GitHub's recommendations, labelled "From GitHub", in our words with a link, next to ours. On 9 Dec the dashboard shows three, all admin switches: Copilot CLI, cloud agent, code review. Developer tips for all three exist already (`cli-terminal`, `delegate-issue`, `review-first-pass`), so they become playbook cards for leads ("turn it on for your org") linking the matching tip; its team rollout guide feeds the team playbook cards (usage stays diagnostic, never a target) | Mohamed (9 Dec) | B1, B2 |
| README "Docs" list: add `docs/research/` once a second research note exists | PR #48 review round 1 | later |
| GitHub's phases on screen use the newest dashboard names: Chat-first users, Phase 1 · Code-first, Phase 2 · Agent-first, Phase 3 · Multi-agent. The export's raw label ("No Cohort", "Phase 1") stays in the data; "Chat-first users" only for No Cohort people with some Copilot use, people with none get no GitHub label. Our five phase names stay the same (Mohamed, 9 Dec) | Mohamed (9 Dec) | B1, B2 (`githubCohortName` in `phase-mappings.ts` since A0b-2) |
| Install Impeccable in the repo from Mohamed's laptop (the rest of "Run `/impeccable init`", now in plan-done.md) | Step 2 | after v1 |
| A small check that a move from plan.md to plan-done.md loses no lines (a sorted line diff), run when rows move | PR #53 review round 1 | later |
| Share the `/me` result and stage with your lead: a consent tick each time a profile file or team pack carries them (spec section 7) | B1a | B3c |
| Junior track and a short senior version of the questions (B1, B2, B4) once pilot feedback on D-05 is in | B1a, decision 166 | after a pilot |
| One profile file is both your own record and the copy you send: B1a adds a tick to leave results out of a copy; consider a separate private file if people mix them up | PR #52 review round 1 | after pilot feedback |
| The `/me` 2×2 grid gives the axis scores only in its caption: add the self-assessment scores and thresholds to Reference when it covers the self-check | PR #52 review round 1 | later |
| Your credits by model on `/me` (spec: "own credits by model"): the usage export has no split by model, so `/me` shows one total; add the split when a file has one | B1b, decision 175 | later |
| Several GitHub handles per person: a personal handle, a company one, and for consultants one per client company. Today a profile holds one handle and one work email (ADR-0045), so usage under another handle counts as someone else, and `/me` finds only one. Decide how a person lists more IDs, how a lead sees one person once (not three), and how a consultant keeps each client's Circle apart (privacy: one client must never see another's usage) | Mohamed (9 Dec) | ADR, then A0c or later |
| One place for developers: B5 joins Profile & tips (growth plan tips, AI Fluency detail, tip ticks) and the full self-assessment into `/me`, so there are no two apps side by side. Until then `/me` links to both (Mohamed chose links for now, decision 180) | Mohamed (9 Dec) | B5 |
| Two question sets: `/me` asks 14 questions (spec section 7), the old Self-assessment 42 (ADR-0016). Decide whether the 42 stay (as "more questions" on `/me`, reusing your 14 answers) or go in B5, so a person is never asked the same thing twice | Mohamed (9 Dec) | ADR, before B5a |
| Same check for leads: `/team` and the old Team board, Investment and Split metrics do overlapping jobs. List what each board still sends people to the old tabs for, and bring it over or link it from the card that needs it | Mohamed (9 Dec) | B5 |
| A Playwright journey test for leads (`/team`), like `e2e/developer-journey.spec.ts`; fix each dead end or second wording found (project: `e2e/project-lead-journey.spec.ts` since B4, value: `e2e/vp-journey.spec.ts` since B3a) | Mohamed (9 Dec) | B5 |
| Apply "One hero per board" (DESIGN.md, Layout) to `/team` when it is next touched (`/project` has it since B4, `/value` since B3a) | PR #57 review round 1 | B5b |
| `/me`: consider folding "Keep your result" (profile file) in with the other setup cards, so all setup sits together after the answers | PR #57 review round 1 | B5 |
| One owner for loaded usage files: `/me` keeps its own per-file list (`myUsage`) next to `state.files` and `state.metrics`. Let Files and data and `/me` share one per-file list, so both can remove a single file | PR #57 review round 2 | B5 |
| `/project`: lead time, change failure rate and rework (OC-01 to OC-03) from the delivery file, per project (the file is team-week today; a project needs repo-week or a project column) | B4 | after O1 |
| Team packs keep usage days only for people with a profile in the Circle, so after reloading a pack a project's phases and credits count only roster people who have a profile. Keep days for roster people too, or say so on the board | B4 | after B4 |
| `/project` credits: let the lead choose a split other than equal for people on several projects (the "about" figure rests on our choice) | PR #60 review round 1 | later |
| Check the repository report's field names against a real `repos-1-day` export when an organisation admin supplies one (checked against GitHub's docs and example schema only) | PR #60 review round 1 | Mohamed |
| `/project` roster: say how many entries were typed twice or matched the same login (`rosterLogins` keeps the first silently) | PR #60 review round 1 | later |
| Release notes check: confirm an item removed from Coming next appears in the release history or the open release PR, so a PR can't remove the wrong item | PR #67 review round 1 | if drift comes back |
