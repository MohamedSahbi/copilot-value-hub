# ADR-0048: Fewer and lighter review rounds

- **Status:** Accepted (Mohamed, 9 Dec 2026, decision card)
- **Date:** 2026-12-09
- **Tags:** process, agents, review
- **Decision log:** item 165
- **Relates to:** ADR-0031 (amends when the reviewer runs and what it runs)

## Context
ADR-0031 runs the `pr-reviewer` after every round of fixes, and every run is a full review that also runs `npm ci`, lint, tests, build and e2e. Across 18 PRs (#22 to #50) that gave 59 review rounds, about 3.3 per PR. PR #46 had 9 rounds, and the last 6 all said "ready for human review". PR #47 had 8. The checks repeat what the author ran and what CI runs on every push, and later rounds re-read the whole diff. One thread hit the usage limit in the middle of a round.

## Decision
- Round 1 is a full review, as ADR-0031 says. From round 2, the reviewer reviews only the changes since the commit it last reviewed (each report names it on a `Reviewed commit:` line) and checks that each earlier Must fix is fixed.
- The reviewer doesn't run lint, tests, build or e2e. It reads the PR's CI results; a failed check is a Must fix. `npm audit` runs only when the diff changes dependencies.
- The author runs the reviewer again only after changing code to fix a Must fix item or to carry out an owner's decision. Not after "ready for human review", and not for fixes to tests, docs, wording or Should fix items.
- Two rounds at most. If round 2 still says "fix first", the author fixes it, replies on the PR, and leaves the PR to the owner.
- The Claude Code reviewer runs on Sonnet (`model: sonnet`); the threads that build keep their own model.
- Everything else in ADR-0031 stays: a posted report on every run, findings to the PR's owner, Later items in the Backlog, test data with each PR.

## Consequences
- About half the reviewer runs, and each later run reads a small diff instead of the whole PR.
- A problem that only shows when the checks run is caught by CI, not by the reviewer; the reviewer reports "CI pending" when CI has no result yet.
- A Sonnet reviewer may miss things Opus would catch. If reviews get worse, switch it back in the agent file.

## Alternatives considered
- Keep ADR-0031 as it is: rejected, most later rounds found nothing new.
- No reviewer on small PRs: rejected for now; one round is cheap once it skips the checks.
