---
name: decision-check
description: 'Check a plan, issue, or PR against the architecture decision records in docs/adr and report conflicts. Use before starting work, when a request seems to contradict the design, or when reviewing a large PR.'
---

# Decision check

## Procedure

1. Read `docs/adr/README.md` (the index). Pick the ADRs whose title or tags touch the plan or PR, and open only those.
2. List the ADRs the work touches. Also list which `.github/skills/` apply, and say so if none covers part of the work.
3. For each ADR, state: complies / conflicts / not covered.
4. For a conflict, quote the decision and propose the smallest compliant alternative.
5. For "not covered", propose a new ADR (next free number, status Proposed) with context, decision and alternatives. Do not implement it until a human accepts it.
6. Never change what an accepted ADR decides. A change is a new ADR that supersedes it, plus an index update in the same PR.
7. One exception (ADR-0034): a wording-only edit of an accepted ADR (the decision stays the same, for example a clearer or more neutral sentence) may be made in place when the owner approves it and the decision log records it with the ADR number. Anything that changes what is allowed, required or chosen is not wording-only.

## Output

A table: ADR | Status | Note. Then a one-line verdict: proceed / proceed with changes / stop for decision.
