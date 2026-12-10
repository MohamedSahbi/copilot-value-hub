# ADR-0054: Who counts on a board: your own IDs on `/me`, a typed roster on `/project`

- **Status:** Accepted
- **Date:** 2026-12-10
- **Tags:** privacy, identity, projects
- **Decision log:** items 175, 185, 186
- **Relates to:** ADR-0021, ADR-0033, ADR-0039, ADR-0044, ADR-0045

## Context
A usage export names everyone in the organisation. Each board must decide whose rows count. On `/me`, Mohamed chose on 9 Dec (decision 175) that with a team's usage file loaded only the IDs in your own profile count, and no handle can be typed. A project (ADR-0039) needs a roster, because the exports don't say who worked in which repository, and that roster can only come from the project lead. D-01 asked whether the privacy rules are enough to show project numbers without a data protection officer.

## Decision
- **`/me`**: with a team's usage file loaded, `/me` reads usage only for the IDs in your own profile (handle or work email). No handle can be typed there, also not when making a profile while a team's file is loaded; that profile has no handle.
- **`/project`**: the project lead types the roster, one person per line, by GitHub handle, work email or both (decision 186). A roster entry matches usage the way profiles do (ADR-0021, ADR-0045): handle with the Circle's handle ending removed, work email, a pairing made in Files and data, or a loaded profile that holds both IDs.
- The project board shows totals for the project only, never one person, and nothing while the roster has fewer people than the Circle's "Hide teams with fewer than N people" (5 by default; the Circle can lower it, ADR-0044). Per-person and phase numbers also need N people on the roster with Copilot use in the 28 days.
- D-01 (decision 185): project numbers ship with the current rules (codes outside the Circle, N people minimum, sharing by choice) without a data protection officer. The board says what a works council may still ask: what the numbers are for, who sees the roster, how long files are kept.

- Nothing on the board lets one person be worked out: how many people on the roster are in the usage export shows only from N, and the credits range shows its low and high ends only when the people also on another project, and those on no other, are each 0 or at least N; otherwise only "about" shows (PR #60 review).

## Consequences
- A team pack carries the project's roster as typed, work emails included. It is the lead's own pack: a pack sent on outside the Circle must not hold rosters (the codes step, B3, ADR-0045).
- The roster is the lead's claim; the board can't check it. Totals only, under N nothing, keep a wrong or tiny roster from singling anyone out.
- A team's board keeps using profiles and the reports list (ADR-0033); only projects use a typed roster.

## Alternatives considered
- Roster only from people already in the Circle (reports list or profiles): rejected, many projects would start empty and the exports already name everyone.
- Wait for a works council before showing project numbers: rejected by the owner for now; the privacy pack (Backlog) is where a works council gets its answers.
