# ADR-0024: Usage statistics with GoatCounter on the public site only

- **Status:** Accepted
- **Date:** 2026-12-07
- **Tags:** analytics, privacy
- **Decision log:** items 37

## Context
We need to know which features are used to decide what to improve, without tracking people.

## Decision
- GoatCounter (open source, cookieless, no consent banner needed) on the **public site only**.
- Page views plus named feature events (for example "board opened", "Fluency attached"). Never handles, file contents or numbers.
- Off by default in self-hosted builds (one build setting).
- Named in the privacy pack.

## Consequences
- The public site makes one third-party call (ADR-0028 allows only this).

## Alternatives considered
- No statistics: rejected, we'd be guessing.
- Google Analytics: rejected (cookies, consent).
