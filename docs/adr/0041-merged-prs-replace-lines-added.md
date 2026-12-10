# ADR-0041: Merged PRs replace lines added in "Credits vs output"

- **Status:** Accepted, amended 2026-12-10 (decision 203); the old chart still waits on check V-15
- **Date:** 2026-12-08
- **Tags:** metrics
- **Decision log:** items 112, 203
- **Relates to:** ADR-0029

## Context
The KPI review drops lines of code as a KPI: talk S1 used and abandoned it, talk S2 called it a terrible metric, and NBER w35275 finds lines rise far faster than releases with sync agents. The current chart plots lines added per person. GitHub reported per-user PR counts on 4 Dec 2026, but its field reference does not yet list `pull_requests` on per-user rows.

## Decision
Once a real per-user export shows `pull_requests`, the chart's main axis becomes merged PRs per active developer (OUT-01), with PR size (OUT-04) beside it. Until then the chart stays, captioned "lines are activity, not value".

## Consequences
- `metric-definitions.md` Part 3 holds the OUT-01 row; "Credits per 100 lines" is retired with the chart change.

## Alternatives considered
- Remove the chart now: rejected, it is the only output signal available without delivery data today.

## Amendment (2026-12-10, decision 203)
Merged PRs per person come from the delivery file first, not from GitHub's exports. The delivery file counts every repository host the kit reads (Azure DevOps and GitHub today), so a company on Azure Repos is measured the same way as one on GitHub. On `/value`, OUT-01 is Σ prs_merged in the latest 4 weeks ÷ people who used Copilot then ÷ 4, with OUT-04 PR size beside it. GitHub's organisation report gives merged PRs per GitHub phase (`totals_by_ai_adoption_phase` with `total_pull_requests_merged` and `users_in_phase_28d`, checked 10 Dec in GitHub's example schema and changelog, V-16): it covers GitHub repos only and GitHub's three phases, so it may be shown later as an extra line beside the main number, labelled "GitHub phases" and a correlation, never instead of it. V-15 (per-user `pull_requests`) now matters only for the old "Credits vs output" chart, which goes with `/explore` in B5.
