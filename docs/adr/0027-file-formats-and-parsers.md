# ADR-0027: Versioned file formats and tolerant parsers

- **Status:** Accepted
- **Date:** 2026-12-07
- **Tags:** data, formats
- **Decision log:** architecture review defaults, accepted 2026-12-07

## Context
Files travel between people and versions, and GitHub adds NDJSON fields often.

## Decision
- Every file the tool writes (profile, team pack) carries a `schema` version; unknown major versions are refused with a clear message.
- Parsers ignore unknown fields and are tested against recorded sample files.
- Large NDJSON files are parsed as a stream in a web worker.

## Consequences
- Sample files must be refreshed when GitHub changes the export.

## Alternatives considered
- Strict parsers: rejected, they break on every upstream change.
