## What and why

<!-- The task this PR implements (handover prompt, step or issue) and what changed. -->

## How to test

<!-- Steps for checking the change by hand, using the files in test-data/<feature>/ (see test-data/README.md).
     Name the files, where to load them, and what you should see.
     Nothing changes for the user (docs, CI, refactor)? Write "No test data: <reason>". -->

Test data: `test-data/…/`

1.
2.

## Checks

- [ ] `npm run lint`, `npm test`, `npm run build`
- [ ] `npm run test:e2e` (UI changes)
- [ ] Test data added or updated, or "No test data" with a reason
- [ ] `feat`/`fix` only: title of 90 characters or less in plain words, and "Coming next" in `src/data/roadmap.ts` updated (remove what ships, add what starts), or a "No roadmap change: <reason>" line
- [ ] `pr-reviewer` run after opening, and again only after code fixes for a Must fix (two rounds at most, ADR-0048); each report posted on this PR
- [ ] Every "Later" item from the reviews added to the Backlog in `docs/planning/plan.md`
- [ ] No real company names or real people's data (ADR-0025)
