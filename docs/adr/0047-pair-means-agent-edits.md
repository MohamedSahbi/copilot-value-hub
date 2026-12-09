# ADR-0047: Pair means agent edits written to files

- **Status:** Accepted (Mohamed, 9 Dec, decision card)
- **Date:** 2026-12-09
- **Tags:** metrics, multi-tool
- **Decision log:** item 152
- **Relates to:** ADR-0043 (amends its GitHub mapping), ADR-0046

## Context
ADR-0043 says GitHub's Phase 1 maps to Pair "when IDE agent mode is engaged", and the adapter read that from the `used_agent` and `used_vscode_agent` flags. Mohamed shared a real 28-day GitHub export (used locally only) and asked to align with GitHub. On it, about 9% of people used agent mode in the chat panel without any agent edits, and GitHub put them in No Cohort. GitHub's phases count agent edits written to files (`agent_edit` in `totals_by_feature`) and treat agent mode chat as chat.

## Decision
- Pair (`ide_agent`) comes from a `totals_by_feature` entry with `feature: "agent_edit"` and any activity count above 0.
- `used_agent` (agent mode in the chat panel) and `used_vscode_agent` (the VS Code Agents window) add `chat`.
- Pair stays its own phase between Assist and Delegate, so ADR-0043's reason for not using GitHub's three phases still holds.

## Consequences
- People where GitHub's phase differs fell from about 10% to about 1% on that export. Most of the rest had activity before the export's 28 days.
- Someone who talks to an agent but never lets it edit files is Assist, not Pair.
- `agent_edit` was seen in a real export, not yet in GitHub's field reference: V-17 checks it.
- The older tabs still treat `used_agent` as agent work ("Agent days share"); they are aligned when they move to canonical rows (Backlog).

## Alternatives considered
- Keep `used_agent` as Pair: about 10% of people differ from GitHub.
- Use `chat_panel_agent_mode` as Pair: it is a conversation too, and GitHub doesn't count it as Phase 1.
- Keep the Agents window as Pair: about 1% more differences on that export, for a signal that says nothing about edits.
