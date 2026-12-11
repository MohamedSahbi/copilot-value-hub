# Team board (`/team`)

**What it checks (step B2):** the team lead's board, "How is my team doing?": movement between phases since the team's baseline (DEP-01), who has started (ADO-01), who is ready for a next step (ADO-03), the tiles that wait for other files (OUT-03 with OUT-04, EXP-05), playbook cards on red signals, and "Show in GitHub's terms". All files are synthetic: the invented team Osprey from `test-data/adapter-layer/` (ADR-0025). Run `npm run dev` and open the app in a private window.

| File | What it is |
| --- | --- |
| `../adapter-layer/team-pack-osprey-profiles.json` | 5 profiles in team Osprey (reused) |
| `usage-osprey-september.ndjson` | GitHub's per-user report for the 5 handles, weekdays 28 August to 28 September 2026 |
| `usage-osprey-october-november.ndjson` | The same 5 handles, weekdays 29 September to 27 November 2026 |

What the files hold. From 1 October two people take a step: `pine-dev-sample` adds agent edits, `fern-dev-sample` adds Copilot CLI.

| Handle | Until 30 Sept | From 1 Oct | GitHub's label |
| --- | --- | --- | --- |
| pine-dev-sample | completions: 1 Assist | completions and agent edits: 2 Pair | Phase 1 |
| moss-dev-sample | chat: 1 Assist | the same | No Cohort (Chat-first users) |
| fern-dev-sample | completions, agent edits: 2 Pair | adds Copilot CLI: 3 Delegate | Phase 1, then Phase 2 |
| reed-dev-sample | completions: 1 Assist | the same | Phase 1 |
| sage-lead-sample | Copilot CLI and the cloud agent: 4 Orchestrate | the same | Phase 3 |

## 1. The whole board

1. Open the app, then **Open every view** (or go to `/#/explore`), **Files & data** › **Load files**: load the Osprey team pack, then both usage files (one at a time, or all three at once).
2. Click **Copilot Value Hub** at the top, then **How is my team doing?**
3. **Phases: how much work people hand to AI**: "Median phase: Assist at baseline, Pair now"; "Pair or higher (phase 2+): 2 of 5 at baseline, 3 of 5 now"; "Baseline: 28 Aug 2026 to 24 Sept 2026, set when this team's usage was first loaded". The table: Assist 3 → 2 (-1), Pair 1 → 1, Delegate 0 → 1 (+1), Orchestrate 1 → 1.
4. Switch on **Show in GitHub's terms**: Chat-first users 1, Phase 1 · Code-first 2, Phase 2 · Agent-first 1, Phase 3 · Multi-agent 1, "compared with GitHub phases, May 2026", and "here they agree for everyone".
5. **Who has started**: "Everyone has started"; Used Copilot 5 of 5, Engaged 5 of 5, Hand work to agents 2 of 5 (40%).
6. **Ready for a next step**: "3 of 5 (60%) engaged people" (moss, reed and sage work as they did 90 days ago; no names are shown).
7. **Time to first review, with PR size** and **Reuse and community** say which file fills them and show no number.
8. **Next steps for the team**: one card, "Show what's new every two weeks", because half the engaged people or more are ready for a next step.

## 2. Only the newer file

1. Fresh page. Load the Osprey team pack and only `usage-osprey-october-november.ndjson`, then open **How is my team doing?**
2. The baseline is 29 Sept to 26 Oct 2026 (the first 28 days of this load).
3. **Ready for a next step** says "Needs 90 days of usage. Loaded: 60 days."

## 3. Profiles only, or nothing

1. Fresh page, `/#/team`: "Nothing is loaded yet", with **Load your own files** first and **Try the demo** next to it.
2. Load only the Osprey team pack: the board says "Load the usage export to fill this board".

## 4. The demo, and teams under 5 people

1. Fresh page, `/#/team`, **Try the demo**: the board fills in place. It opens on Cloud Automation ("Median phase: Pair at baseline, Delegate now", no card). The line under the picker says "2 teams under 5 people are combined. Change in Settings."
2. Pick **Fleet Insights**: two cards, "Try agent edits together" and "Check the agents are switched on for your organisation" (From GitHub).
3. Pick **Small teams combined (2 teams, 5 people)**: only 4 of them use Copilot, so **Phases: how much work people hand to AI** and **Who has started** both say "Not enough data" and show no counts under 5. The combined row has no baseline: its teams are under 5 people.
4. In **Settings** set "Hide teams with fewer than N people" to 1, come back: every team has its own row, and small teams show a "Low confidence" label.
