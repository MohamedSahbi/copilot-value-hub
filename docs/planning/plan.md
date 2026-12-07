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
| 1 | Clean base: Dependabot PRs merged (#1, #6, #9), done in PR #10 and closed (#2, #4, #5, #7) or closed for Vite 8 (#8); Vitest unit tests, Playwright + axe-core smoke test in CI | 0026 | In review |
| 2 | Circle wording ("room/solo" to Circle) and the visibility choice on the upload page. Install Impeccable first. | 0008, 0010 | Next |
| 3 | File schemas and data rules: zod schemas, handle matching and unmatched list, group floors, tip status in the profile file + "forget me", several Fluency exports, context notes | 0027, 0021, 0011, 0022, 0005, 0018 | |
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
| e2e first-visit test: also close the auto-opened guide and check focus lands on "Before you read this board" | PR #10 re-review | 2 |
