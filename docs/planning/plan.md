# Plan

Last updated: 2026-12-07

| Step | What | Status |
|---|---|---|
| 1 | Add skills: find existing ones first, write only what's missing | Done (see skills.md) |
| 2 | Grill every decision, including all v2.5 plan decisions | Done: 38 decisions |
| 3 | Write ADRs (one file each + index) in `docs/adr/` from the decision log | Done: 30 ADRs (26 accepted, 4 proposed) |
| 4 | Set up the repo `copilot-value-hub` (personal, MIT, no employer names) and move in the demo, docs, ADRs | Done: private repo MohamedSahbi/copilot-value-hub, first commit fbb86fe, CI green |

## Source material
- `Copilot_Value_Hub_MVP_Plan.md` v2.5 (6 Dec 2026): starting point only, every decision is being re-discussed
- `GitHub_Copilot_Value_Measurement_Framework.md`: 8 perspectives, guardrails, cadence
- `copilot-value-hub/`: demo built in Microsoft Copilot Cowork (React, Vite, shadcn)

## Repo name
`copilot-value-hub` (recommended, not yet confirmed as created). README must say it is community-built, not an official GitHub tool.

## Backlog
Follow-ups from PR reviews and elsewhere, not yet in a step. Move an item into a step when it is planned.

| Item | From | Suggested step |
|---|---|---|
| Give e2e its own tsconfig instead of adding the DOM lib to tsconfig.node.json | PR #10 review | 5 |
| Radar chart is aria-hidden with no text alternative: show scores as text or a hidden table | PR #10 review | 4 |
| `parseCsv` keeps the `'` that `csvCell` adds, so "-2" round-trips as "'-2": decide and test | PR #10 review | 3 |
| Fail e2e on axe "moderate" findings once current ones are fixed | PR #10 review | 5 |
