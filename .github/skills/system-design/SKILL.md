---
name: system-design
description: 'Design or evaluate components, data flows, file formats and architecture with explicit trade-offs. Use when planning a new feature, boundary, data flow or file contract, before proposing a new ADR.'
---

# System design

Adapted from the `system-design` skill in anthropics/knowledge-work-plugins (Apache-2.0). Always read `docs/adr/README.md` first: a design that conflicts with an ADR stops and names the ADR (use `decision-check`).

## Framework

1. **Requirements.** Functional behaviour; non-functional targets (privacy, file size, browser performance, accessibility); constraints (static site only, no maintainer backend, public repo, self-hosted variant).
2. **High-level design.** Components, data flow inside the browser, file formats in and out, where each piece of data lives and for how long.
3. **Deep dive.** File schemas and versions, parsing of untrusted input, joins on GitHub handle, group-size rules, what is shown to whom.
4. **Reliability.** Unknown file versions, partial data, large files, upstream format changes, what the user sees when something is missing.
5. **Trade-offs.** For every choice state the alternative, the cost, and what would make you revisit it.

## Output

A short structured design: assumptions, data flow, decision list with trade-offs, open questions (never invent decisions), and what to revisit later. Proposed new decisions go in a new ADR with status Proposed.
