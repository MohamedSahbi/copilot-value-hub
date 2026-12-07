# ADR-0007: Two ways to run it: public try-out site and self-hosted

- **Status:** Accepted
- **Date:** 2026-12-07
- **Tags:** hosting, deployment
- **Decision log:** items 18

## Context
People want to try it with no setup; companies want history in their own storage.

## Decision
- **Public site:** stateless. It loads files, shows the board, then forgets. A lead can download a **team pack** (a file) and upload it next time for history, comparison and an evolution timeline. The public site is never linked to any storage.
- **Self-hosted:** a company deploys the same static build internally. Only self-hosted deployments can link to the company's own storage (ADR-0009).
- Self-hosting docs stay simple: plain static files on any static host.

## Consequences
- No storage settings exist in the public build.
- The team pack format must stay backward compatible (ADR-0027).

## Alternatives considered
- Let companies point the public site at their storage: rejected; storage linking is for self-hosted only.
