# ADR-0016: One versioned question bank, overridable with one JSON file

- **Status:** Accepted, amended by ADR-0057 (question bank 3: `/me` asks what the KPIs need and four questions of context)
- **Date:** 2026-12-07
- **Tags:** content, assessment
- **Decision log:** items 19

## Context
AI tooling changes fast, so the questions must evolve, while old answers stay comparable.

## Decision
- One fixed question bank in the repo, versioned.
- A company can override it with one JSON file.
- Every profile records the bank version; comparisons map old versions where possible.

## Consequences
- Changing a question needs a version bump and a mapping note.

## Alternatives considered
- Free-form custom question builders: rejected for v1 complexity.
