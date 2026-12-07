# ADR-0033: The Circle knows its lead and members

- **Status:** Accepted
- **Date:** 2026-12-07
- **Tags:** privacy, ux, data
- **Decision log:** items 55, 56

## Context
Until now a Circle was a name, a view and floors. A lead could not say who is in it, so the board could not tell "3 people shared" from "3 of 8 people shared", and a file from someone outside the team was counted like any other. The owner asked for the lead and their direct reports to be part of the Circle itself (step 3, "A+B": a team name plus a list of reports).

## Decision
- Settings › Your Circle gains:
  - **Your team**: the team name members should use. The invite link carries it (`team=`) and prefills the Self-assessment, so a typo doesn't split the team.
  - **You (the lead)**: the lead's GitHub handle.
  - **Your direct reports**: up to 50 GitHub handles, one per line or comma separated. Handles are cleaned like matching (ADR-0021): trimmed, no `@`, lowercase, the handle ending removed when comparing.
  - **Count my own answers in the team average**: on by default. When off, the lead's profile is left out of the Team board and Investment, but still listed in Files & data and Profile & tips.
- With a list of reports:
  - The Team board says "N of M direct reports shared".
  - Files & data lists who it is **waiting for** and flags files from people not on the list as **Not in your Circle**, with **Add to Circle**. Nothing is hidden or dropped automatically.
  - The lead's profile is tagged **Lead**.
- Privacy:
  - The invite link never carries the list of reports or the lead's handle.
  - This browser remembers the lead's handle and the "count my own answers" choice, but **not** the list of reports (it names people). The list lives in memory and in the team pack (`settings.lead`, `settings.members`, `settings.countLead`), which the lead keeps.
  - At team level (ADR-0010) the board shows only the count; names appear only in Files & data, with a note to nudge people kindly and never to chase them.

## Consequences
- A lead sees how many reports have shared without asking around.
- Leads who don't fill in the list see no change.
- After a refresh the list is gone until the team pack is loaded again; the Settings text says so.

## Alternatives considered
- Remember the list in the browser: rejected for now, it keeps names on the device (ADR-0022 allows only the handle and preferences).
- Put the list in the invite link: rejected, every member would see who else is in the Circle and the link would name people.
- Drop files from people not on the list: rejected, the lead decides; a flag is enough.
