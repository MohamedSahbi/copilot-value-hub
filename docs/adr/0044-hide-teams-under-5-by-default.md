# ADR-0044: Hide teams with fewer than 5 people by default, and combine them

- **Status:** Accepted, supersedes ADR-0032's defaults and how small teams are shown
- **Date:** 2026-12-08
- **Tags:** privacy, analytics, ux
- **Decision log:** items 125, 126, 127

## Context
ADR-0032 lets a Circle choose the minimum team size shown, with defaults of 1 (one team) and 3 (several teams). The boards' KPIs (ADR-0036) assume at least 5 people. Mohamed (8 Dec) chose a safer default that a Circle can lower, and asked that small teams still count in the whole, so numbers stay accurate.

## Decision
- In Settings › Your Circle, the setting is called **"Hide teams with fewer than N people"**. N is 5 by default, for one team and for several teams; the Circle's creator can lower it to 1, 2 or 3. The app, the docs and the board use only these words (no "floor", no "group").
- Totals for the Circle count everyone, small teams included (as today).
- Teams under N are not dropped: they are combined into one row, **"Small teams combined (2 teams, 6 people)"**, once together they reach N. If they are still under N together, the next smallest team joins the combined row, so no team can be worked out by subtracting the others from the total.
- When the whole Circle together is under N, nothing shows except the empty state, as today.
- The board says it in one line, for example "2 teams under 5 people are combined. Change in Settings."
- Invite links keep carrying the one-team value (`min=`); a link without it means 5. Values already saved in a Circle or a team pack stay, because members agreed to them; only new Circles start at 5.
- Everything else in ADR-0032 stays (decided from all loaded profiles, role filter needs 2, comments follow the same rule, head counts on rows, low-confidence label under 5 when a Circle lowers N).

## Consequences
- Small teams stay visible in the totals and, combined, as a row, without singling anyone out. It also stops working out a hidden team by subtracting the others from the total.
- Built in its own PR (step A9), with tests and test data, after this ADR is accepted.

## Alternatives considered
- Keep 1 and 3 as defaults: rejected by the owner, a safer start is wanted.
- A fixed 5 no Circle can lower (the KPI review): rejected, the Circle chooses (ADR-0032).
- Only hide small teams: rejected, their people would disappear from the rows and the numbers would look incomplete.
