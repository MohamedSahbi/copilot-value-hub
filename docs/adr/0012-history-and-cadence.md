# ADR-0012: History through team packs or dated files; reassess every 6 weeks

- **Status:** Accepted
- **Date:** 2026-12-07
- **Tags:** history, trends
- **Decision log:** items 23

## Context
Trends show whether investment pays off. The public site keeps nothing.

## Decision
- Default cadence: reassess every **6 weeks**, configurable.
- **Public site:** history lives in the team pack file the lead downloads and uploads again. Nothing is saved anywhere; it lives in the browser only during the session.
- **Self-hosted:** profiles are saved as dated files in the company's storage.

## Consequences
- Losing the team pack file means losing history on the public site; the UI must say so.

## Alternatives considered
- Browser storage for history: rejected (ADR-0022).
