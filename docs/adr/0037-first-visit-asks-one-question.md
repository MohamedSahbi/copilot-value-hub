# ADR-0037: First visit asks one question; one route per board

- **Status:** Accepted, amends ADR-0002
- **Date:** 2026-12-08
- **Tags:** ux, navigation
- **Decision log:** items 104, 105, 106, 139

## Context
A first visit shows seven tabs and a 37-question assessment before any result. Leads, VPs, developers and project leads need different first numbers.

## Decision
- The landing page asks one question, under the heading "Start with your question", with four answers: Where am I with AI? (`/me`), How is my team doing? (`/team`), Is AI paying off? (`/value`), How is AI helping my project? (`/project`).
- Each board shows five or six headline tiles from the 28 KPIs (ADR-0036); the rest sit under "Go deeper". Every board links to Reference, Files and data, and Settings.
- Boards ship one per PR. The current tab page moves to `/explore` and is removed after the last board ships, except Files and data and Settings.
- Developers start with a quick pass of 6 questions (F1, F2, F6, B1, B4, B5) and a provisional result; "Sharpen this result" adds the rest.
- ADR-0002 still decides how much a board can show from what is loaded.

## Consequences
- Routing grows from one route to five plus `/explore`. E2e and axe checks are added per board.
- A board with too little data shows sample data or names the file that fills it.
- Polish on screens that only `/explore` keeps is not worth doing any more (decision 124).

## Alternatives considered
- A layer of boards over the existing tabs: rejected, two navigation models would remain for good.
- One big restructure: rejected, too large a PR.
- A role switch with no question: rejected in favour of asking intent.
