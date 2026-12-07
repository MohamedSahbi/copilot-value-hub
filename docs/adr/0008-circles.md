# ADR-0008: Circles: one shared link where a team uploads together

- **Status:** Accepted
- **Date:** 2026-12-07
- **Tags:** collaboration, naming
- **Decision log:** items 6, 13, 14

## Context
Developers hesitate to share data if they feel exposed. A shared link where everyone uploads individually and results are seen together encourages sharing. Idea taken from buzzword-bingo.app ('play alone or live with colleagues').

## Decision
- The shared upload space is called a **Circle**. A Circle can hold one squad or several.
- The creator gets a share link; members upload their own profile through it.
- On the public site, a Circle is the lead loading members' files in one session; self-hosted, the link points to the company's storage.
- The words "room" and "solo" are not used.

## Consequences
- One name across UI, docs and code.

## Alternatives considered
- "Room", "Squad", "Team space", "Session": rejected; Circle fits several squads and feels peer-level.
