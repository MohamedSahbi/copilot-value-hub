# ADR-0043: One universal phase scale for every AI tool

- **Status:** Accepted
- **Date:** 2026-12-08
- **Tags:** metrics, multi-tool
- **Decision log:** items 115, 116, 118, 120, 133, 134

## Context
No cross-vendor phase standard exists. GitHub publishes per-person adoption phases for Copilot only (since May 2026); Microsoft's Frontier Firm phases describe organisations; Claude Code and Cursor publish usage signals but no phases. Human-automation research treats automation as a continuum of levels (Parasuraman, Sheridan and Wickens, 2000); NBER w35275 finds output grows with each tool generation (autocomplete, sync agents, async agents).

## Decision
- One scale for every tool, describing how much work the person hands to AI, not skill: 0 Not engaged, 1 Assist, 2 Pair, 3 Delegate, 4 Orchestrate. A mode counts when used on 2 or more distinct days in 28; the person gets the highest phase reached.
- Vendor phases are a translation layer shown beside the universal phase, never instead of it. Each mapping is stored as versioned data (`tool`, `vendor_label`, `universal_phase`, `rule`, `source_url`, `checked_on`); old versions are kept so history stays correct. GitHub mapping: No cohort → 0 (chat-only users → 1), Phase 1 → 1 or 2 (Pair when IDE agent mode is engaged), Phase 2 → 3, Phase 3 → 4.
- Copilot CLI counts as Delegate, following GitHub's rule (D-02, decided 8 Dec: decisions 118 and 133).
- Phases are never averaged. A person's overall phase is their reach (highest in any tool, tool named); a team's single number is the median, labelled as such.
- The telemetry phase (Measured) and the self-assessment quadrant (Estimated) are shown side by side on the developer's own page and never merged into one score; neither is shown to managers person by person.
- Moving out of phases 0–1 is tracked as a team distribution only; a higher phase is not better for every task, so Outcome and Experience KPIs judge whether moving up paid off.
- Phase goals (D-10): a developer may set a private personal phase goal for the next 28-day window on `/me` and see their own progress; it is never shown to managers or counted in team numbers. There is no team phase goal: a team usage target pushes people to use AI for show (Atlassian 2026: 41% of developers use AI more than needed because it's expected). Leads see the team's phase movement against its baseline instead.

## Consequences
- Classification runs per tool; DEP-01 becomes per-tool distributions plus a combined view by reach.
- Every translated label shows its mapping version, for example "GitHub phases, May 2026".
- Tests: no chart shows a mean phase; a vendor-label mismatch raises a warning and changes no value; the chat-only case.
- D-08 decided 8 Dec: the five names as drafted, chat-only users are Assist (decisions 120 and 134). D-09 decided 9 Dec: "How GitHub classifies you" shows on the developer's own page; team views show counts per GitHub phase, never who (decision 162).

## Alternatives considered
- Adopt GitHub's three phases: rejected, they merge completion and IDE agent mode, which behave very differently, and they cover one vendor.
- Average phases across tools: rejected, ordered categories have no meaningful mean.
- Skill labels ("beginner", "laggard"): rejected, they read as ranking.
