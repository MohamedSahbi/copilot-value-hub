# ADR-0049: GitHub's phase label shows on your own page; team views show counts only

- **Status:** Accepted, amends ADR-0043
- **Date:** 2026-12-09
- **Tags:** privacy, metrics, ux
- **Decision log:** items 167, 174

## Context
ADR-0043 shows vendor phases beside the universal phase and left D-09 open: does "How GitHub classifies you" show on the developer's own page only, or also on team views? Privacy comes first for the individual, then the team, then the Circle.

## Decision
- Mohamed decided D-09 on 9 Dec (decision card): a person's GitHub label shows on their own `/me` page, beside their phase, never instead of it.
- Team views may show how many people are in each GitHub phase (for example "show in GitHub's terms" on `/team`), under the Circle's "Hide teams with fewer than N people". They never show who has which label, in either view of the Circle.
- Every GitHub label on screen uses GitHub's newest names (decision 160) and names its mapping version (AT-18).

## Consequences
- `/me` reads the person's own usage days and shows the label (B1b). `/team` counts labels and never lists people by label (B2).
- ADR-0043's "Still open: D-09" is answered here; ADR-0043 is not edited (ADR-0034).

## Alternatives considered
- Own page only, nothing on teams: rejected, a team view in GitHub's terms helps leads compare with GitHub's dashboard without naming anyone.
- Also per person on team views in a Circle where the lead sees each person: rejected, a vendor label next to a name reads as a ranking.
