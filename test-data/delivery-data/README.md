# Delivery data (`/team`, "Time to first review, with PR size")

**What it checks (step O1):** the delivery file and its kit. The file holds one row per team and week (merged PRs, PR size, hours to first review, reviews per reviewer, merged PRs without review) and no names. It fills "Time to first review, with PR size" (OUT-03 with OUT-04) on the team board. All files are synthetic: the invented team Osprey from `test-data/adapter-layer/` (ADR-0025). Run `npm run dev` and open the app in a private window.

| File | What it is |
| --- | --- |
| `../adapter-layer/team-pack-osprey-profiles.json` | 5 profiles in team Osprey (reused) |
| `../team-board/usage-osprey-september.ndjson` | GitHub's usage report for the 5 people (reused), so the board has a team to show |
| `delivery-osprey.csv` | Osprey, 6 weeks from 19 October 2026; the latest 4 weeks have 26 merged PRs |
| `delivery-osprey-few-prs.csv` | Osprey, 4 weeks with 16 merged PRs: under 20 |
| `delivery-osprey-by-repo.csv` | Osprey, 4 weeks split over 2 repos (`byRepo`), 30 merged PRs |
| `delivery-settings.example.json` | A settings file for the kit's script, with an invented organisation |

## 1. The tile with enough PRs

1. Open the app, then **Open every view** (or go to `/#/explore`), **Files & data** › **Load files**: load the Osprey team pack, the September usage file and `delivery-osprey.csv`.
2. **Files & data** › **Delivery data** says "Loaded: delivery data for 1 team, 6 weeks." The file list says the same for the CSV.
3. Click **Copilot Value Hub** at the top, then **How is my team doing?**
4. **Time to first review, with PR size**: "4 weeks, 2 Nov 2026 to 29 Nov 2026: 26 merged PRs."; time to first review **8 hours** median, "1 PR in 10 waits 35 hours or more (p90)"; PR size **160 lines** changed, median, "1 PR in 10 changes 650 lines or more (p90)"; below them, **Merged without review**: **10 of 26** merged PRs (38%), "These PRs are not in the time to first review." (the `prs_unreviewed` column). The two October weeks are older than the 4 weeks and don't count.

## 2. Under 20 merged PRs

1. In **Files & data** › **Delivery data**, choose **Remove delivery data**, then load `delivery-osprey-few-prs.csv`.
2. On the team board the tile says "16 merged PRs" and, for time to first review, "Not enough data. Fewer than 20 merged PRs in the 4 weeks". PR size still shows: **105 lines**. No "Merged without review" number either: it follows the same 20-PR rule.

## 3. One row per repo

1. **Remove delivery data**, then load `delivery-osprey-by-repo.csv`.
2. **Delivery data** says "Loaded: delivery data for 1 team, 2 repos, 4 weeks."
3. On the team board the tile adds the two repos up: "4 weeks, 2 Nov 2026 to 29 Nov 2026: 30 merged PRs.", **9 hours** to first review (p90 40), PR size **125 lines** (p90 550), and **Merged without review: 6 of 30** (20%).

## 4. No delivery file

Without a delivery file the tile says "No delivery data for this team yet." and offers the kit on the spot: one "Download the kit" button (a zip (the skill folder `copilot-value-hub/` with `SKILL.md`, its steps in `references/`, its scripts in `scripts/` and a `README.md` of tips and FAQ)), one line to unzip it into the skills folder, the CSV template, and where to load the result.

## 5. The demo

**Try the demo** on the team board: every demo team has 13 weeks of invented delivery rows. Cloud Automation shows 1.9 hours to first review and 56 lines per PR; Customer Portal, whose PRs grew over the weeks, shows 14 hours and 221 lines. **Leave the demo** takes the rows out again.

## 6. The kit's script (optional, needs your own sign-in)

Copy `delivery-settings.example.json` to `~/copilot-value-hub-data/delivery-settings.json`, put your own organisation, repos and teams in it, then run `node public/delivery-kit/copilot-value-hub/scripts/make-delivery-file.mjs`. It writes `~/copilot-value-hub-data/delivery.csv`, with counts only; everything the kit keeps is in that one folder. To start from your clones instead, `--find-repos ~/Repositories` prints a draft settings file (remote URLs only) with "team" left to fill; `--find-projects <org>` does the same from one Azure DevOps organisation. Add `"byRepo": true` to the settings (or `--by-repo`) for one row per repo and week. `--check` prints the field names one PR has (no values), to check a source. For each repo the script also says how many production deployments it found ("12 production deployments, 1 failed") or "No production environment": a GitHub environment or Azure Pipelines environment named `production` or `prod` (or the names in `"production"` in the settings). With one, the file's `deploys`, `change_failure_rate` and `lead_time_hours_median` are filled, and `/value`'s "Time to ship, with failed releases" shows them (the same columns as `test-data/value-board/delivery-osprey-13-weeks.csv`).
