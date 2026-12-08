# ADR-0042: Every source goes through one adapter interface

- **Status:** Accepted
- **Date:** 2026-12-08
- **Tags:** architecture
- **Decision log:** item 113
- **Relates to:** ADR-0005, ADR-0007, ADR-0009, ADR-0027

## Context
The self-hosted edition (own storage, scheduled data retrieval) is parked, but two choices made now decide whether it is cheap later.

## Decision
- Every data source is read through `Adapter { raw → canonical rows + warnings }`, with a declaration of which canonical entities and fields it fills. A file picked by hand today and a connector later produce the same rows.
- Views and KPI functions read only canonical rows, never export fields.
- Baseline and Scope live in the data model, not in UI state.

## Consequences
- The board work (ADR-0037) reads through the adapter layer from step A0.
- When the self-hosted edition is unparked, "no data off the device" becomes "no egress outside the deployment", with a server-side salt, in its own ADR.

## Alternatives considered
- Decide the whole self-hosted architecture now: deferred, delivered in small steps.
