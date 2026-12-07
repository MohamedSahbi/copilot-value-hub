# ADR-0032: Group floors are a Circle setting

- **Status:** Accepted, supersedes ADR-0011
- **Date:** 2026-12-07
- **Tags:** privacy, analytics, ux
- **Decision log:** items 45, 46

## Context
ADR-0011 fixed the smallest group: 3 for department views, none for a lead's own team. In step 3 the owner decided that hiding small teams is not the tool's call to make: a single contributor can lift a whole team, and a team of one is still a team. But at team level (ADR-0010) a team of one shows that person's own answers as "the team average", so members must be told.

## Decision
- The Circle's creator sets when a small team's numbers are hidden, in Settings under "Your Circle" › "Small teams", with the options: always show it (even if 1 person shared), or hide it if fewer than 2, 3 or 5 people shared:
  - **Own team** (the Circle's loaded profiles are one team): default **1**, every team is shown.
  - **Several teams** (the loaded profiles hold more than one team, for example a department): default **3**. This is decided from all loaded profiles, never from the board filters, so picking one small team can't lower the floor, and teams under the floor are not offered in the Team filter.
- Under the floor the board shows nothing about the selection, not even its overall score.
- At team level (ADR-0010) a role filter narrows a team to a subgroup members were not told about, so it needs at least 2 people. Voices leave out the role when fewer than max(2, floor) people in that team share it, and with a role filter a comment is shown only when at least max(2, floor) people in its team have that role.
- Groups under **5** people get a "low confidence" label that explains it (one person's week moves the average a lot). The label never hides anything.
- The own-team setting travels in the invite link (`min=`), next to the Circle name and view. "Who sees your answers" tells members plainly what it means, for example "If you're the only one in your team, the team average is your own answers."
- Team rows show their head count, so a lead reads a team of one for what it is.
- Voices (comments) follow the same floor as team rows.

## Consequences
- Small squads and single contributors are visible by default; a lead who wants more privacy raises the floor.
- Old invite links without `min` mean the default (every team shown).

## Alternatives considered
- Keep ADR-0011's fixed floors: rejected by the owner, the organisation should choose.
- A floor of 3 for team-level Circles: rejected, it hides single contributors; telling members openly is enough.
