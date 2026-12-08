# ADR-0045: One person, many IDs inside a Circle, one code outside it

- **Status:** Accepted
- **Date:** 2026-12-08
- **Tags:** data, identity, privacy, multi-tool
- **Decision log:** items 117, 132

## Context
ADR-0021 matches people across files by GitHub handle. That works for Copilot, but other AI tools (Claude, Cursor and others) name people by work email, not by GitHub handle (ADR-0043 plans more tools). Matching on handles alone would mean pairing every person by hand for each new tool. Meanwhile, handles or emails should not travel beyond the Circle where people agreed to share. Privacy priority is the individual first, then the team, then the Circle.

## Decision
- **Inside a Circle**, a person is one entry that can have several IDs: a GitHub handle and a work email for now, more when a tool needs one. A file matches a person when any of their IDs matches.
- IDs are cleaned as in ADR-0021: trimmed, lowercased, the handle ending removed. Where they come from:
  - the developer's own profile file (handle, and an optional work email they type themselves);
  - the lead's list of direct reports (ADR-0033), which can take a handle and an email per person;
  - the "unmatched" list in Files & data, where pairing a file by hand adds that ID to the person.
- **Outside the Circle**, a person is one code: a salted SHA-256 of the ID the person was first added with, using a secret made when the Circle is created. That ID stays the person's code source when other IDs are added or removed later. The same person gets the same code in every tool and in every period, so cross-tool charts and history still line up. CSV exports and team packs sent on to someone else (a department roll-up, ADR-0013) carry only the code, never a handle, email or name.
- The Circle's secret and the list of reports stay in the team pack the lead keeps, as today (ADR-0012, ADR-0033). A pack sent on is a separate copy that holds only codes. The secret is never in the invite link, never in a pack sent on, and never in browser storage (ADR-0022).
- Nothing is hashed at import: inside the Circle the lead still sees and pairs IDs by hand.

## Consequences
- Adding a tool that names people by email needs no new matching rules, only its adapter (ADR-0042).
- A lead who loses the team pack they keep also loses the secret; codes then change and history no longer lines up. The UI says so where it already warns about losing the team pack (ADR-0012).
- A code is pseudonymous, not anonymous: whoever holds the secret could work handles out. That is why the secret stays with the lead.
- Amends ADR-0021 (matching on more IDs than the GitHub handle) and settles the "pseudonymise what travels" rule in `docs/specs/boards-and-kpis.md`.

## Alternatives considered
- GitHub handle only, with a code outside the Circle: rejected, every tool that gives emails would need hand pairing.
- A code everywhere, made at import: rejected, leads could no longer pair files with people by hand.
- Emails or handles everywhere: rejected, real work emails would travel in exports and packs.
