# ADR-0011: Smallest group: 3 for department views, none for a lead's own team

- **Status:** Superseded by ADR-0032
- **Date:** 2026-12-07
- **Tags:** privacy, analytics
- **Decision log:** items 22

## Context
Small groups let readers work out individual answers. A team lead already knows their team.

## Decision
- Department and higher views show a group's numbers only with **3 or more** people, with a "low confidence" flag below **5**.
- **No floor** when a team lead views their own team.

## Consequences
- Small squads remain usable.

## Alternatives considered
- Floor of 5 everywhere (metrics portal): rejected, too strict for small teams.
