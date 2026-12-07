# Agent instructions

- Read `docs/adr/README.md` before any change; open only the ADRs that apply. Run the `decision-check` skill for plans and large PRs.
- Static site only: no server, no network calls except GoatCounter on the public build (ADR-0006, ADR-0024, ADR-0028).
- Data stays in memory; only the handle and preferences may use localStorage (ADR-0022).
- Render user text as text, never HTML (ADR-0028). CSV exports go through `src/lib/csv.ts`.
- No employer names or real people's data in the repo; sample data is synthetic (ADR-0025).
- Load skills only when the task needs them.
- Before finishing: `npm run lint`, `npm test` and `npm run build` must pass. For UI changes also run `npm run test:e2e` (Playwright with axe-core; set `PW_CHROMIUM_PATH` to use a Chromium that is already installed).
- Unit tests sit next to the code as `*.test.ts`; browser tests live in `e2e/`.
