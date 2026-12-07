# ADR-0030: Versioned releases for self-hosters

- **Status:** Accepted
- **Date:** 2026-12-07
- **Tags:** release, self-hosted
- **Decision log:** architecture review defaults, accepted 2026-12-07

## Context
Self-hosters need to know exactly what code they run.

## Decision
- Semantic versions; each release ships the static build with checksums.
- Self-hosters are told to pin a release.

## Consequences
- A release workflow is needed.

## Alternatives considered
- Build from main: rejected for self-hosted use.
