# ADR-0005: Data sources: assessment always, usage export and Fluency optional

- **Status:** Accepted
- **Date:** 2026-12-07
- **Tags:** data, privacy
- **Decision log:** items 1, 12, 30, 31

## Context
Not everyone can get every file. The board must still be useful with the least data.

## Decision
- **Assessment** (self-reported profile): always present.
- **GitHub usage metrics NDJSON** (per-user report, sliced per team, ADR-0014): optional.
- **AI Engineering Fluency export** (`fluency --json`): optional per person. A developer may attach one export per machine; the tool adds them together. A developer can leave Fluency out entirely, but cannot edit it.
- Each chart says which file unlocks it, for example "add the usage export to see credits vs output".

## Consequences
- Low bar for a first try.
- Merging several Fluency exports needs a clear rule for overlapping days.

## Alternatives considered
- Require all sources: rejected, blocks most teams.
