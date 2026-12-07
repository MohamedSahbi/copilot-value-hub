# ADR-0029: One document defines every formula

- **Status:** Accepted
- **Date:** 2026-12-07
- **Tags:** analytics, transparency
- **Decision log:** architecture review defaults, accepted 2026-12-07

## Context
People trust numbers they can check.

## Decision
- `docs/metric-definitions.md` defines every computed number: inputs, formula, source, confidence.
- The app's calculation panels show the same definitions.

## Consequences
- A metric is not added without its definition.

## Alternatives considered
- Definitions only in code: rejected.
