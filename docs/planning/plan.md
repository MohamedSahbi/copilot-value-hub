# Plan

Last updated: 2026-12-07

## Setup (done)

| Step | What | Status |
|---|---|---|
| 1 | Add skills: find existing ones first, write only what's missing | Done (see skills.md) |
| 2 | Grill every decision, including all v2.5 plan decisions | Done: 42 decisions |
| 3 | Write ADRs (one file each + index) in `docs/adr/` from the decision log | Done: 30 ADRs, all accepted |
| 4 | Set up the repo `copilot-value-hub` (personal, MIT, no employer names) and move in the demo, docs, ADRs | Done: private repo MohamedSahbi/copilot-value-hub, CI green |

## Build v1 (agreed 7 Dec 2026)

One thread and one PR per step. Each thread ends with a handover prompt for the next step.

| Step | What | ADRs | Status |
|---|---|---|---|
| 1 | Clean base: Dependabot PRs merged (#1, #6, #9), done in PR #10 and closed (#2, #4, #5, #7) or closed for Vite 8 (#8); Vitest unit tests, Playwright + axe-core smoke test in CI | 0026 | Done (PR #10) |
| 2 | Circle wording ("room/solo" to Circle) and the visibility choice on the upload page. Install Impeccable first. Done: "Your Circle" in Settings (name, team level or each person, coaching note, invite link), "Who sees your answers" on the Self-assessment, team level hides names on the Team board | 0008, 0010, 0019 | In review |
| 3 | File schemas and data rules (include `circleName` and `visibility` in the team pack schema; read the old `boardName`): zod schemas, handle matching and unmatched list, group floors, tip status in the profile file + "forget me", several Fluency exports, context notes | 0027, 0021, 0011, 0022, 0005, 0018 | |
| 4 | Metric definitions doc first, then value chain charts, Experience lens and ROI ranges | 0029, 0003, 0004 | |
| 5 | Ship: code-split the bundle, GoatCounter on the public build, release-please | 0024, 0030 | |

Not in v1: Vite 8 upgrade (needed for `@vitejs/plugin-react` 6; Dependabot PR closed). Self-hosted storage layout and a tool-neutral rename stay in "Later" (open-questions.md).

## Source material
- `Copilot_Value_Hub_MVP_Plan.md` v2.5 (6 Dec 2026): starting point only, every decision is being re-discussed
- `GitHub_Copilot_Value_Measurement_Framework.md`: 8 perspectives, guardrails, cadence
- `copilot-value-hub/`: demo built in Microsoft Copilot Cowork (React, Vite, shadcn)

## Backlog
Follow-ups from PR reviews and elsewhere, not yet in a step. Move an item into a step when it is planned.

| Item | From | Suggested step |
|---|---|---|
| Give e2e its own tsconfig instead of adding the DOM lib to tsconfig.node.json | PR #10 review | 5 |
| Radar chart is aria-hidden with no text alternative: show scores as text or a hidden table | PR #10 review | 4 |
| `parseCsv` keeps the `'` that `csvCell` adds, so "-2" round-trips as "'-2": decide and test | PR #10 review | 3 |
| Fail e2e on axe "moderate" findings once current ones are fixed | PR #10 review | 5 |
| ~~e2e first-visit test: also close the auto-opened guide and check focus lands on "Before you read this board"~~ Done in step 2 | PR #10 re-review | 2 |
| Run `/impeccable init` with Mohamed to write PRODUCT.md (and DESIGN.md from the current look), then install Impeccable in the repo from his laptop: the cloud session could not download it | Step 2 | 4 |
| Files & data still lists names and handles in a team-level Circle (agreed: the lead manages the files and matches usage data); single scores and profiles are hidden. Revisit with the group floors | Step 2 | 3 |
| Ask to confirm, and tell the lead to inform the Circle, when the view is switched after profiles are loaded, or changed by loading a team pack (ADR-0010 "no hidden switch") | PR #12 review | 3 |
| axe-scan the team-level "No profile of yours yet" state on Profile & tips (the smoke test opens it as "each person") | PR #12 re-review | 3 |
| Team level: Board team rows and Voices ("role, team") can point to one person when a team or role has one member; handle with the group floors (ADR-0011) | PR #12 re-review | 3 |
| Show the Circle name and view in the profile file preview, and record the view the member saw in the file | PR #12 review | 3 |
| GoatCounter must never send the invite hash (`#/?circle=…`) as the page path: Circle names can identify a team | PR #12 review | 5 |
| Remove `?circle=…&view=…` from the address after it is read, so a reload or screenshot doesn't show it | PR #12 review | 3 |
