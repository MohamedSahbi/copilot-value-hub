# ADR-0059: The section switches go with the 42 questions

- **Status:** Accepted
- **Date:** 2026-12-12
- **Tags:** configuration, privacy
- **Amends:** ADR-0015
- **Decision log:** item 227 (the owner confirmed removing both switches, 12 Dec)

## Context
ADR-0015 let a Circle's lead switch sections on or off (Credits & usage, Model choice, AI fluency and five more, plus Usage metrics), and the invite carried the switched-off ones (`off=`). Each section was a group of the 42 self-assessment questions. ADR-0057 removed those questions: `/me` asks what the 28 KPIs need. The switches then turned nothing on or off that a person could see, and "Leader mindset statements" added two questions that no longer exist.

## Decision
- Settings has no section switches and no "Leader mindset statements" (B5c).
- Every section is on. A section switched off in an older browser, team pack or invite is on again, because no screen could switch it back.
- New invites don't carry `off=`; older invites that do still open.
- What a lead can still choose stays in Settings: the Circle, what they see (ADR-0010), the team size they hide (ADR-0044) and Costs per team (ADR-0040).

## Consequences
- One less thing for a first-time lead to read. Nothing the boards show changes.
- `HubSettings.enabled` stays in the code for now (always on) and goes with the other dead code from the old views.

## Alternatives considered
- Keep "Usage metrics" and "AI Fluency" as switches: rejected. Not loading a file does the same, and a switch that hides loaded data is a second way to the same result.
