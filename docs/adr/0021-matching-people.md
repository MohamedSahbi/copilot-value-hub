# ADR-0021: Matching people across files by GitHub handle, kept simple

- **Status:** Accepted
- **Date:** 2026-12-07
- **Tags:** data, identity
- **Decision log:** items 34

## Context
The profile, Fluency export and NDJSON are joined on the GitHub handle. Typos and Enterprise Managed Users suffixes break joins.

## Decision
- Handles are lowercased automatically.
- One optional setting: a handle suffix to strip (for example an EMU `_company` ending).
- Files that still don't match appear in a short "unmatched" list where the lead pairs them by hand.

## Consequences
- No fuzzy matching or mapping tables.

## Alternatives considered
- Mapping files and rules engines: rejected, too complex.
