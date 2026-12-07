# ADR-0022: The browser keeps only the handle and preferences

- **Status:** Accepted
- **Date:** 2026-12-07
- **Tags:** privacy, storage
- **Decision log:** items 35

## Context
The public site 'loads, then forgets'.

## Decision
- Only the handle and preferences are kept in local storage.
- All assessment data stays in memory and is gone when the tab closes.
- A "forget me on this device" button clears the rest.
- To return to tips, the developer re-opens their own profile file; tips are stored inside it.

## Consequences
- No accidental data left on shared machines.

## Alternatives considered
- Keep profiles in local storage: rejected.
