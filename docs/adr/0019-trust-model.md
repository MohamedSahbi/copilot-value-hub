# ADR-0019: Trust model: a coaching tool, not an audit tool

- **Status:** Accepted
- **Date:** 2026-12-07
- **Tags:** security, data, ethics
- **Decision log:** items 32

## Context
Without a server, nothing proves a file wasn't edited outside the tool.

## Decision
- The tool is for coaching and investment decisions, never for performance appraisal.
- Every number is labelled with its source.
- Mismatches between sources are flagged (for example, Fluency shows heavy agent use while the NDJSON shows none).

## Consequences
- No file signing in v1.

## Alternatives considered
- Signed files: rejected, needs a server (ADR-0006).
