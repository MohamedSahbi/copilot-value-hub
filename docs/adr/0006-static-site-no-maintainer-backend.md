# ADR-0006: Static website only; the maintainer never hosts anyone's data

- **Status:** Accepted
- **Date:** 2026-12-07
- **Tags:** architecture, hosting, privacy
- **Decision log:** items 10, 25

## Context
The project is personal and open to everyone. Hosting other companies' employee data would make the maintainer a data processor and slow every security review.

## Decision
- The app is a static website. All processing happens in the browser.
- No server, database or sign-in run by the maintainer.
- A backend is added only if a real need appears, through a new ADR.

## Consequences
- Security review is about a static site only.
- Features that need a server (signed files, live sync on the public site) are out.

## Alternatives considered
- Hosted API and database: rejected (cost, liability, data residency).
- Hosted real-time service (Firebase style): rejected for company data.
