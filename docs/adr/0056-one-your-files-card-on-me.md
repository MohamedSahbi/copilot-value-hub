# ADR-0056: One "Your files" card on `/me` names and loads every file

- **Status:** Accepted
- **Date:** 2026-12-11
- **Tags:** ux, data
- **Decision log:** item 211
- **Relates to:** ADR-0010, ADR-0022, ADR-0037, ADR-0042; amends ADR-0055 (where "Load my files" sits)

## Context
The Q2 UX review (F3) found that an empty `/me` had four file buttons and two green buttons, that answering left nine choices at the bottom, and that "Load my files" moved and changed style between states. ADR-0055 put that button under "Add your data" while a card waited for a file, and next to your profile file after that, and each card kept its own one-file button. Mohamed chose option A from three mockups (11 Dec, card).

## Decision
- One **Your files** card on `/me` names every file the page takes: your profile file, your AI Fluency file (when the Circle has it on) and the GitHub Copilot usage export. Each file shows "Loaded" or "Not loaded" in words.
- It is the only place on `/me` that loads or removes files. "Load my files" takes the folder (ADR-0055). Each row has its own button, "Open your profile file" or "Add one" / "Add another", and lists the files loaded there, each with Remove. The cards above only show what the files fill. A card with nothing to show is not drawn.
- The card sits after the answer, in the same place and style in every state.
- Until a file the kit gathers is loaded, the kit's skill shows first as steps (Mohamed, 11 Dec). After that it folds away under "No folder yet?".
- One green button per screen: the top card's step. "Load my files" and "Make my profile file" are outline buttons.
- `/me` keeps the label "Load my files" (Q2 F14). It takes one folder of only your own files, and the kit names that button in its steps.

## Consequences
- A first visit sees one list of three files and one way to fill it.
- The handle form in **Your phase** shows only once usage is loaded (Backlog, U2).
- B5 joins `/me` with Files & data and can reuse this card.

## Alternatives considered
- **B, a files strip under the title:** compact and never moves, but it wraps to four lines on a phone and hides how to get each file behind "Details".
- **C, today's "Add your data" made quieter:** the smallest change, but the buttons still end up in two places once the cards fill.
