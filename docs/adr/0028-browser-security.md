# ADR-0028: Browser security rules

- **Status:** Accepted
- **Date:** 2026-12-07
- **Tags:** security
- **Decision log:** architecture review defaults, accepted 2026-12-07

## Context
All data handling happens in the browser, including untrusted uploaded files.

## Decision
- Strict Content Security Policy.
- No third-party calls except GoatCounter on the public site (ADR-0024).
- Free text is rendered as plain text, never HTML.
- CSV exports are escaped against formula injection.

## Consequences
- Libraries that inject remote scripts are not allowed.

## Alternatives considered
- No CSP: rejected.
