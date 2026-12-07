# Agent instructions

- Read `docs/adr/README.md` before any change; open only the ADRs that apply. Run the `decision-check` skill for plans and large PRs.
- Static site only: no server, no network calls except GoatCounter on the public build (ADR-0006, ADR-0024, ADR-0028).
- Data stays in memory; only the handle and preferences may use localStorage (ADR-0022).
- Render user text as text, never HTML (ADR-0028). CSV exports go through `src/lib/csv.ts`.
- No real company names or real people's data in the repo; sample data is synthetic (ADR-0025).
- Load skills only when the task needs them.
- Before finishing: `npm run lint`, `npm test` and `npm run build` must pass. For UI changes also run `npm run test:e2e` (Playwright with axe-core; set `PW_CHROMIUM_PATH` to use a Chromium that is already installed).
- Unit tests sit next to the code as `*.test.ts`; browser tests live in `e2e/`.
- Test data: a PR that adds or changes a feature someone can see or try ships synthetic test data for it, so the owner can check it by hand. Put the files in `test-data/<feature>/` with a short `README.md` (what to load, where, and what you should see), or extend the built-in sample when that is enough. Fill in "How to test" in the PR template with those steps. Synthetic only: invented handles and team names, no real company names or real people (ADR-0025). Say "No test data: <reason>" when nothing changes for the user (docs, CI, refactors). See `test-data/README.md`.
- After opening a PR, and again after each round of fixes, run the `pr-reviewer` agent (Claude Code: `.claude/agents/pr-reviewer.md`; Copilot: `.github/agents/pr-reviewer.agent.md`) with the PR number and the task it implements. The reviewer posts its report as a new PR comment on every run ("PR review, round N"), so every round stays on the PR; if it could not post, post its report unchanged yourself before you fix anything. Fix every Must fix item (use judgement: a reviewer can be wrong; say why when you don't fix one), then reply on the PR with what you fixed and what you didn't, and why. Add every "Later" item to the Backlog in `docs/planning/plan.md` in the same PR, so nothing is lost. If the verdict is "stop for a decision", ask the owner before going on. If you review a PR that another thread owns, send the fix list to that thread and the "Later" items to the coordinator for the plan; don't fix it yourself.
- Every handover prompt for a next step carries both rules above: test data with each PR, and a posted review on every reviewer run.
