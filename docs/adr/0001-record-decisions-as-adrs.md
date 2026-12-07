# ADR-0001: Record decisions as one ADR file each, with an index

- **Status:** Accepted, amended by ADR-0034
- **Date:** 2026-12-07
- **Tags:** process, agents
- **Decision log:** items 20

## Context
Decisions must be easy for people and AI agents to find. A single long decision record (908 lines in the author's metrics portal) forces an agent to load everything for every check.

## Decision
- One file per decision: `docs/adr/NNNN-short-name.md`, using this template (Status, Context, Decision, Consequences, Alternatives).
- `docs/adr/README.md` is the index: one line per ADR with ID, title, status and tags. Agents read the index first and open only the ADRs they need.
- ADRs are not rewritten once accepted. A changed decision gets a new ADR with status "Accepted, supersedes ADR-NNNN", and the old one is marked "Superseded by ADR-NNNN".
- Status values: Proposed, Accepted, Superseded, Rejected.
- The `decision-check` skill checks plans and PRs against the index.

## Consequences
- Small context per check; clean history in git.
- The index must be kept up to date in the same PR as any ADR change.

## Alternatives considered
- One long decision record: rejected, too much context per check.
