# Agent instructions

- Read `docs/adr/README.md` before any change; open only the ADRs that apply. Run the `decision-check` skill for plans and large PRs.
- Static site only: no server, no network calls except GoatCounter on the public build (ADR-0006, ADR-0024, ADR-0028).
- Data stays in memory; only the handle and preferences may use localStorage (ADR-0022).
- Render user text as text, never HTML (ADR-0028). CSV exports go through `src/lib/csv.ts`.
- No employer names or real people's data in the repo; sample data is synthetic (ADR-0025).
- Load skills only when the task needs them.
- Before finishing: `npm run lint`, `npm test` and `npm run build` must pass. For UI changes also run `npm run test:e2e` (Playwright with axe-core; set `PW_CHROMIUM_PATH` to use a Chromium that is already installed).
- Unit tests sit next to the code as `*.test.ts`; browser tests live in `e2e/`.
- After opening a PR, and again after each round of fixes, run the `pr-reviewer` agent (Claude Code: `.claude/agents/pr-reviewer.md`; Copilot: `.github/agents/pr-reviewer.agent.md`) with the PR number and the task it implements. Fix every Must fix item (use judgement: a reviewer can be wrong; say why when you don't fix one), then post the final report as one PR comment. Add every "Later" item to the Backlog in `docs/planning/plan.md` in the same PR, so nothing is lost. If the verdict is "stop for a decision", ask the owner before going on. If you review a PR that another thread owns, send the fix list to that thread and the "Later" items to the coordinator for the plan; don't fix it yourself.
