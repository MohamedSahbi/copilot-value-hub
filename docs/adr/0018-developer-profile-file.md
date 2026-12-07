# ADR-0018: The developer's profile file: full preview, editable self-assessment, context notes

- **Status:** Accepted
- **Date:** 2026-12-07
- **Tags:** privacy, data, ux
- **Decision log:** items 29

## Context
Willingness to share depends on knowing exactly what is shared. Machine data can be wrong (for example, several laptops).

## Decision
- Before sharing, the developer sees everything their file contains.
- They can edit only their self-assessment and free text.
- They cannot change Fluency or NDJSON content in the tool (they can leave Fluency out, ADR-0005).
- They can add **context notes** when they think the data is inaccurate.

## Consequences
- Context notes are shown next to the numbers they explain.

## Alternatives considered
- Allow editing machine data: rejected, numbers would lose meaning.
