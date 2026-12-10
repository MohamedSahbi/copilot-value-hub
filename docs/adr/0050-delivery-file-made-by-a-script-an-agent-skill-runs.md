# ADR-0050: The delivery file is made by a script that an agent skill runs

- **Status:** Accepted
- **Date:** 2026-12-10
- **Tags:** data, architecture, outcomes, agents
- **Decision log:** items 182, 190, 191
- **Relates to:** ADR-0006, ADR-0027, ADR-0028, ADR-0042, ADR-0044

## Context
OUT-03 (time to first review) and OUT-04 (PR size) need delivery data that the Copilot usage export doesn't have. Many teams, Mohamed's included, keep their code in Azure Repos, where GitHub's numbers are empty. The app makes no network calls (ADR-0006, ADR-0028), so the data has to be made on the user's machine and loaded as a file. Mohamed chose (decision 182) a script that counts and one agent skill that runs it, with no MCP server for the counting.

## Decision
- **The delivery file** is a CSV with one row per team and week and no names: the columns of `DeliveryRecord` (spec section 2) plus `review_hours_p90`, which OUT-03's p90 needs. `team_key` is the team's name as in people's profiles; `week_start` is the Monday (UTC). `repo_key` is empty by default; a team that wants detail per repo sets `"byRepo": true` in the settings (or runs with `--by-repo`) and gets one row per repo and week instead, which the hub adds up to the team again (decision 194). A new run replaces every row of the same team and week, so a file never holds both kinds for one week. For the first setup, `--find-repos <folder>` reads only the remote URLs of the clones in a folder and prints a draft settings file with the team left blank, and `--find-projects <org>` lists every project of an Azure DevOps organisation the same way (decision 195). The team board offers the skill as one zip and one unzip line (decision 196); it never runs on its own, so the settings file stays the one list of repos and the counts don't depend on what is cloned. Empty means no data, never 0. The hub tells it from a profiles CSV by its `team_key` and `week_start` header and reads it through the one adapter interface (ADR-0042) with a tolerant parser (ADR-0027): unknown columns load with a warning, a value that can't be right for its column is left empty with a reason.
- **The script** (`make-delivery-file.mjs`, Node 18+, no packages) runs on the user's machine with their own sign-in (`az login`, `gh auth login`), counts there and writes only counts. A rerun replaces the weeks it counts again and keeps the others. Everything it keeps lives in one folder, `~/copilot-value-hub-data/` (Mohamed, 10 Dec): the settings (`delivery-settings.json`, `schema: cvh.delivery-settings/1`), the delivery file and the git history copies. `--check` prints the field names of one PR, never values.
- **What it counts**, for merged PRs (Azure DevOps "completed", GitHub "merged"), by the week they merged:
  - PR size: lines added plus deleted. GitHub gives `additions` and `deletions`. Azure DevOps' REST API gives no line counts, so the script asks git: `git diff --shortstat` between the PR's `lastMergeTargetCommit` and `lastMergeCommit`. It uses the user's clone when the settings name one, else it keeps a history-only copy (`git clone --bare --filter=blob:none`) in the kit's folder, signed in with the same Azure CLI token passed to git in its environment, and fetches only the file contents of the PRs it counts (Mohamed, 10 Dec: users shouldn't have to clone repos).
  - Time to first review: from the PR being opened for review (GitHub: the last `ready_for_review` event, else `created_at`; Azure DevOps: `creationDate`, since it has no documented time for leaving draft) to the first review by someone other than the author. GitHub: the first review's `submitted_at`, bots left out. Azure DevOps: the first written comment, or vote, by someone else in the PR's threads. Votes are recognised by the thread property `CodeReviewThreadType` = `VoteUpdate`, which is not in the REST reference; a `--check` run on a real Azure DevOps project confirmed it on 10 Dec (thread types `VoteUpdate`, `ReviewersUpdate`, `RefUpdate`, `StatusUpdate`, `PolicyStatusUpdate`; comment types `text`, `system`).
  - Reviews per reviewer (OUT-05): reviews by people other than the author ÷ distinct reviewers, per week. The ids stay in the script's memory.
  - Lead time, deploys, change failure rate, rework, incidents, fix times and new work stay empty for now (ADR-0052).
- **The skill** (`SKILL.md` beside the script, Agent Skills format, read by Copilot in VS Code and the CLI and by Claude Code) asks the setup questions, checks the sign-in, runs the script (the user approves the command), checks the CSV and says where to load it. The site serves the skill's files and the template under `delivery-kit/`, and the team board's tile offers them where they are needed; people put the skill in `~/.copilot/skills/delivery-data/` or `~/.claude/skills/delivery-data/`.
- **On the board**, "Time to first review, with PR size" covers a team's latest 4 weeks of rows. "Small teams combined" counts its teams' weeks together, and shows numbers only when every team in it has rows, so no small team shows alone (ADR-0044). Review times need 20 merged PRs in the 4 weeks (spec section 8, rule 1).
- The delivery rows stay in memory like everything else (ADR-0022) and are not in the team pack yet.

## Consequences
- Everyone gets the same numbers from the same repos, and nothing but counts reaches the chat or the file.
- Azure DevOps PR sizes need git on the machine and some disk for the history copies; the script says when sizes are missing.
- PR sizes from `lastMergeTargetCommit` and `lastMergeCommit` worked on a real Azure DevOps repo with a local clone on 10 Dec (every merged PR got a size).
- `DeliveryRecord` gains `review_hours_p90` (spec section 2).

## Alternatives considered
- MCP servers for the counting: rejected (decision 182): slow, costly, numbers that change between runs, and names and titles sent to the model.
- Azure DevOps' file-diff calls for PR size: rejected, they are not in the REST reference and need several calls per file.
- The app fetching from Azure DevOps or GitHub: rejected, no network calls (ADR-0006), and it would need tokens in the browser.
