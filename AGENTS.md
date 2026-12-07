# Agent instructions

- Read `docs/adr/README.md` before any change; open only the ADRs that apply. Run the `decision-check` skill for plans and large PRs.
- Static site only: no server, no network calls except GoatCounter on the public build (ADR-0006, ADR-0024, ADR-0028).
- Data stays in memory; only the handle and preferences may use localStorage (ADR-0022).
- Render user text as text, never HTML (ADR-0028). CSV exports go through `src/lib/csv.ts`.
- No employer names or real people's data in the repo; sample data is synthetic (ADR-0025).
- Load skills only when the task needs them.
- Before finishing: `npm run lint` and `npm run build` must pass.
- After opening a PR, and again after each round of fixes, run the `pr-reviewer` agent (Claude Code: `.claude/agents/pr-reviewer.md`; Copilot: `.github/agents/pr-reviewer.agent.md`) with the PR number and the task it implements. Fix every Must fix item (use judgement: a reviewer can be wrong; say why when you don't fix one), then post the final report as one PR comment. If the verdict is "stop for a decision", ask the owner before going on.
