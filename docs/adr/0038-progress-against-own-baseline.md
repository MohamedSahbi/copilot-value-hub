# ADR-0038: Headlines show progress against the team's or project's own baseline

- **Status:** Accepted
- **Date:** 2026-12-08
- **Tags:** metrics, ux
- **Decision log:** item 107
- **Relates to:** ADR-0012

## Context
Levels invite ranking; change invites improvement. GitHub's metrics team (talk S3) advised comparing a business with itself, by cohort and before/after. The evidence base says the same: compare like with like, never rank teams.

## Decision
- A headline tile shows the change since the scope's baseline first, the level second.
- The baseline is set on a scope's first import and kept in the team pack (public site), or in storage (self-hosted, later).
- Cross-team views sort alphabetically, never by value.

## Consequences
- Team packs gain a baseline block; the first load says "this becomes your baseline".
- A scope without a baseline shows levels only, labelled "no baseline yet".

## Alternatives considered
- Industry benchmarks as the reference: deferred; only dated, published ranges labelled Estimated may be shown beside a value.
