# ADR-0035: Measure added value and progress, not spend

- **Status:** Accepted
- **Date:** 2026-12-08
- **Tags:** positioning, product
- **Decision log:** item 101

## Context
Leaders ask whether AI pays off; billing tools already show spend. Practitioners at GitHub Universe 2026 (talks S1 and S2, see `docs/specs/boards-and-kpis.md`) saw every metric that was fixated on or used as a stick get gamed. Atlassian's State of Developer Experience 2026 survey: 81% of leaders say measuring AI use creates the wrong incentives.

## Decision
- The portal measures added value and journey progress, framed as improvement. It is not a FinOps board.
- Value means engineering added value: productivity, keeping up with the backlog, tech debt, security fixes, and time for learning. The portal does not try to prove revenue.
- PRODUCT.md's positioning gains one line: "A value and progress board, never a spend or punishment board." This is a wording edit of PRODUCT.md, made once this ADR is accepted.

## Consequences
- Cost KPIs are hidden by default (ADR-0040).
- Headlines lead with value and change against a baseline (ADR-0038).
- Usage numbers stay diagnostic and never become targets.

## Alternatives considered
- A cost-first executive board: rejected, it duplicates billing and invites blame.
- No cost at all: rejected, VPs ask about value against investment and would build their own, worse figures.
