# ADR-0014: Splitting the enterprise usage export per team in the browser

- **Status:** Accepted
- **Date:** 2026-12-07
- **Tags:** data, admin
- **Decision log:** items 26

## Context
Only enterprise admins can export the per-user usage NDJSON, and it contains everyone.

## Decision
- A **Split metrics** page: the admin drops in the export, picks the team's handles, and downloads a slice. Everything happens in the admin's browser.
- The admin gives the slice to the lead, who loads it on the public site.
- Automation for self-hosted: decided when we get there.

## Consequences
- About two minutes per team per cycle for the admin.

## Alternatives considered
- Each developer exports their own data: not possible, the report needs org or enterprise rights.
