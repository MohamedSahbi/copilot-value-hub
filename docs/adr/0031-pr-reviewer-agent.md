# ADR-0031: Every PR gets an independent reviewer agent before human review

- **Status:** Accepted (7 Dec 2026, step 5), amended by ADR-0048
- **Date:** 2026-12-07
- **Tags:** process, agents, review

## Context
Build work happens in agent threads, one PR per step. The owner reviews each PR by hand and has to check scope, ADRs and the repo rules himself. The author's metrics portal already uses read-only `spec-reviewer` and `security-reviewer` agents plus the `decision-check` skill for this.

## Decision
- One `pr-reviewer` agent, read-only on the code, defined twice from one procedure: `.claude/agents/pr-reviewer.md` (Claude Code threads) and `.github/agents/pr-reviewer.agent.md` (GitHub Copilot). Both follow `.github/skills/pr-review/SKILL.md`.
- It is a full review: task scope, the ADRs the diff touches (via `decision-check`), code quality (correctness, types, tests, accessibility, performance, docs), security (XSS, untrusted files, data leaving the browser, privacy rules, supply chain, CI, secrets), and the npm checks and CI. It returns a verdict (ready for human review / fix first / stop for a decision), an ADR table and a numbered fix list with file and line.
- The thread that opened the PR runs it after opening and after each round of fixes, and fixes the Must fix items. "Stop for a decision" goes to the owner.
- The reviewer posts its report as a new PR comment on every run ("PR review, round N"), so every round is on the PR, not only the last (Mohamed, 7 Dec 2026). That one comment is its only write. If it cannot post, the thread posts the report unchanged before fixing. After fixing, the thread replies on the PR with what it fixed and what it didn't, and why.
- Findings always go back to the thread that owns the PR; a reviewing thread never fixes someone else's PR. Follow-up ("Later") items are added to the Backlog in `docs/planning/plan.md`, so nothing is lost between threads.
- Every PR that changes something a person can see or try ships synthetic test data in `test-data/<feature>/` with a short README (what to load, where, what you should see), and fills "How to test" in the PR template. A PR where nothing changes for the user says "No test data: <reason>" (decision log 67). The reviewer checks it.
- `CLAUDE.md` imports `AGENTS.md` so Claude Code threads read the same rules as Copilot.

## Consequences
- The owner reads a short report instead of re-checking ADRs on every PR, and can see each round and how the findings were handled.
- The reviewer runs with fresh context, so it does not inherit the author's assumptions; it can still be wrong, so the author may push back with a reason.
- Each review costs one extra agent run per round.

## Alternatives considered
- Separate spec, quality and security reviewers as in the metrics portal: rejected for now; one agent with one checklist is simpler to run in every thread. Split it if reviews get too long or miss things.
- A GitHub Action that reviews on every push: rejected for v1; it needs an API key secret and costs on every push. Revisit if PRs come from people outside agent threads.
