# Adapter layer: phases, baseline and the oldest export

**What it checks (step A0a):** the GitHub usage export now goes through one adapter into canonical rows. You can see it in four places: the list of loaded files says when GitHub's own phase differs from this hub's and names fields the hub doesn't read yet; the first load of a team with enough people sets its baseline; the team pack keeps the baseline and the Circle's secret; and the long-export note names the oldest export. All files are synthetic: invented handles and one invented team, Osprey (ADR-0025). Run `npm run dev` and open the app in a private window.

| File | What it is |
| --- | --- |
| `team-pack-osprey-profiles.json` | A team pack with 5 profiles in team Osprey: `pine-dev-sample`, `moss-dev-sample`, `fern-dev-sample`, `reed-dev-sample`, `sage-lead-sample` |
| `usage-osprey-november.ndjson` | GitHub's per-user report for the same 5 handles, 1 to 28 November 2026, with `totals_by_feature`, GitHub's phase on each line, and one field the hub doesn't read (`used_copilot_spaces`) |
| `usage-osprey-october.ndjson` | October 2026 for `pine-dev-sample` and `dune-dev-sample`, who is missing from November |

What the November file holds, and the phase this hub gives (28 days to 28 November):

| Handle | Used on 2 or more days | This hub | GitHub's label |
| --- | --- | --- | --- |
| pine-dev-sample | completions | 1 Assist | Phase 1 |
| moss-dev-sample | chat only | 1 Assist | No Cohort (GitHub leaves chat out) |
| fern-dev-sample | completions, and agent edits written to files (`agent_edit`) | 2 Pair | Phase 1 |
| reed-dev-sample | completions; Copilot reviews their PRs automatically (passive review) | 3 Delegate (passive review is delegated work, ADR-0046) | Phase 1: set on purpose to show one difference. A real export would say Phase 2, as GitHub counts passive review too |
| sage-lead-sample | Copilot CLI and the cloud agent | 4 Orchestrate | Phase 3 |

## 1. Phase differences and fields not read

1. Open `/#/explore`, then **Files & data** › **Load files** › `team-pack-osprey-profiles.json`.
2. Load `usage-osprey-november.ndjson`.
3. Under "Files loaded in this tab", the usage file says: usage for 5 users; "GitHub's own phase differs from this hub's for 1 person (GitHub phases, May 2026); this hub's phase is kept"; and "fields this hub doesn't read yet: used_copilot_spaces". No handle is named.
4. Under **Usage metrics** › "How this is calculated", the last line says Copilot Chat on GitHub.com and GitHub Mobile are not in the usage export.

## 2. The baseline

1. Same page as above. The message after loading November ends with "a baseline for Osprey: later usage exports are compared with this one".
2. Click **Save team pack** and open the file: `scopes` has team Osprey with `baseline` (1 to 28 November, `people: 5`, `phase_median: 2`, and how many people are in each phase: two Assist, one Pair, one Delegate, one Orchestrate). `secret` is 64 letters and digits, `activity` has the November days of the five Osprey people only (the 28 days to 28 November). `metrics` has no file names.
3. Fresh page: load the saved pack, then `usage-osprey-november.ndjson` again. No new baseline message: the first one stays.
4. Fresh page: in **Settings**, keep "Hide teams with fewer than 5 people". Load the Osprey pack, then only `usage-osprey-october.ndjson`: only one Osprey person has usage, so no baseline is set yet.

## 3. Split metrics

1. Fresh page: load `team-pack-osprey-profiles.json`, then **Split metrics** › **Choose NDJSON report** › `usage-osprey-november.ndjson`, **Use handles from responses**, **Load slice into this board**. The message says "and a baseline for Osprey". Back on **Files & data**, Save team pack: Osprey has the same baseline as above.

## 4. The oldest export

1. Fresh page: load `team-pack-osprey-profiles.json`, `usage-osprey-october.ndjson`, then `usage-osprey-november.ndjson`.
2. **Investment** › "Value chain": the amber note says the export covers 57 days (2026-10-03 to 2026-11-28), much more than a month, and "The oldest rows come from usage-osprey-october.ndjson (2026-10-03 to 2026-10-27)", because `dune-dev-sample` is only in October (`pine-dev-sample`'s October rows are replaced by November's).
3. With only one export loaded, the note names no file.

## 5. Panel notes now worded in one place

Nothing new to see: the notes "Costs per team are switched off…", "No one matched in …" (Investment, value chain) and the usage source per team (Investment quadrants) now come from `src/data/definitions.ts` and `docs/metric-definitions.md`. "No one matched in Fleet Insights. Active seats can't be counted…" is the one wording change.
