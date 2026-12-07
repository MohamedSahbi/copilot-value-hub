# ADR-0015: Sections can be switched on or off per Circle

- **Status:** Accepted
- **Date:** 2026-12-07
- **Tags:** configuration
- **Decision log:** items 27

## Context
Not every organisation wants every section (for example credits or Fluency).

## Decision
- The Circle creator chooses the sections; the settings travel inside the share link.
- Self-hosted deployments can set defaults in one JSON config file.

## Consequences
- Members never need read access to see settings.

## Alternatives considered
- Deployment-only config: rejected, the public site has no deployment of its own per user.
