# ADR-0036: The 28 KPIs are the catalogue, and the repo holds them

- **Status:** Proposed, amends ADR-0029
- **Date:** 2026-12-08
- **Tags:** metrics, governance
- **Decision log:** items 102, 103, 119

## Context
A KPI review (8 Dec 2026) graded 28 KPIs against published research and four GitHub Universe 2026 talks. Its build spec also called itself the single source of truth, competing with `docs/metric-definitions.md` and the ADRs.

## Decision
- The portal shows only the 28 KPIs (INV, ADO, DEP, OUT, OC, EXP) in `docs/metric-definitions.md` Part 3. A new KPI needs a graded source, or an exact formula with its reasoning, and an ADR.
- The repo is the single source of truth: each KPI's formula, window, smallest group, label, pair and evidence live in Part 3. `docs/specs/boards-and-kpis.md` keeps the build rules.
- The portal gets a Reference page listing each KPI's definition, formula and references, generated from the same wording as `src/data/definitions.ts`.
- Typed-in costs stay Solid (ADR-0004), so break-even hours stay Solid (decision 119).
- The ROI range adds the realisation share r (the share of saved time that becomes delivered work), with no default: no ROI is shown until the person sets it (proposed answer, decision 119; gates B3).

## Consequences
- Existing sentences in `metric-definitions.md` Parts 1 and 2 stay word for word (the unit test checks them); Part 3 is added.
- Numbers on today's tabs that are not among the 28 (the 8-perspective scores, Fluency stages, the value chain charts) stay until their board replaces them (ADR-0037, step B5).
- The ROI panel changes once r exists.

## Alternatives considered
- Keep the review's build spec as the truth: rejected, agents and CI cannot see or test it.
- Grow the catalogue freely: rejected, every number must trace to evidence.
