# ADR-0041: Merged PRs replace lines added in "Credits vs output"

- **Status:** Accepted, waits on check V-15
- **Date:** 2026-12-08
- **Tags:** metrics
- **Decision log:** item 112
- **Relates to:** ADR-0029

## Context
The KPI review drops lines of code as a KPI: talk S1 used and abandoned it, talk S2 called it a terrible metric, and NBER w35275 finds lines rise far faster than releases with sync agents. The current chart plots lines added per person. GitHub reported per-user PR counts on 4 Dec 2026, but its field reference does not yet list `pull_requests` on per-user rows.

## Decision
Once a real per-user export shows `pull_requests`, the chart's main axis becomes merged PRs per active developer (OUT-01), with PR size (OUT-04) beside it. Until then the chart stays, captioned "lines are activity, not value".

## Consequences
- `metric-definitions.md` Part 3 holds the OUT-01 row; "Credits per 100 lines" is retired with the chart change.

## Alternatives considered
- Remove the chart now: rejected, it is the only output signal available without delivery data today.
