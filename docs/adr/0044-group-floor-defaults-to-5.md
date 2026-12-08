# ADR-0044: The group floor defaults to 5, and a Circle can lower it

- **Status:** Proposed, supersedes the defaults in ADR-0032
- **Date:** 2026-12-08
- **Tags:** privacy, analytics, ux
- **Decision log:** items 125, 126

## Context
ADR-0032 made the smallest group a Circle setting, with defaults of 1 for a lead's own team and 3 for several teams. The KPI review for the boards (ADR-0036) uses a minimum group of 5 for person-based KPIs. On 8 Dec the owner kept the floor as a Circle setting, but chose a safer start: "default to 5, and in Settings they can override to less" (decision 126).

## Decision
- The floor defaults to **5** people for both the own team and several teams.
- The Circle's creator can lower it in Settings under "Your Circle", with the options 1, 2, 3 or 5, as in ADR-0032. Members are told the chosen floor in "Who sees your answers", as today.
- Everything else in ADR-0032 stays: the floor is decided from all loaded profiles, a role filter at team level needs 2 people, Voices follow the floor, team rows show their head count, and groups under 5 carry the low-confidence label (which now only shows when a Circle lowers its floor).
- Invite links keep carrying the own-team floor (`min=`). A link without `min` means the new default, 5.
- Floors already saved in a Circle's settings or a team pack stay as they are, because members agreed to them; only new Circles start at 5.

## Consequences
- A new Circle hides teams under 5 people until its creator lowers the floor; the empty state says how many people a team needs and where to change it.
- Old invite links without `min` now hide small teams that they used to show; saved Circles keep their floor. The Settings hint says how to lower the floor.
- Built in its own small PR (step A9), with unit and e2e tests and test data, before the boards.

## Alternatives considered
- Keep ADR-0032's defaults (1 and 3): rejected by the owner for the boards, a safer start is wanted.
- A fixed minimum of 5 that no Circle can lower (the KPI review): rejected, the organisation should choose (ADR-0032).
