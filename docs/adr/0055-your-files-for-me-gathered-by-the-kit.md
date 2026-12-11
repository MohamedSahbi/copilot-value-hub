# ADR-0055: Your files for `/me` are gathered by the kit and loaded as one folder

- **Status:** Accepted, amended 2026-12-11 (decision 211)
- **Date:** 2026-12-10
- **Tags:** data, agents, privacy, ux
- **Decision log:** items 183, 198, 199
- **Relates to:** ADR-0005, ADR-0006, ADR-0010, ADR-0018, ADR-0022, ADR-0028, ADR-0042; amends ADR-0050 (the skill's name and layout)

## Context
`/me` reads up to three of a developer's own files: their profile file, their AI Fluency file (made by a command on their machine) and the GitHub Copilot usage export (only an org admin can download it). Finding and loading them one by one was the slowest part of a first visit. The app makes no network calls (ADR-0006, ADR-0028), so the files have to be made and gathered on the person's machine. Mohamed asked (10 Dec, decision 183) for the delivery kit (ADR-0050) to do this as a second job, and for one button on `/me`.

## Decision
- **One kit, one skill, two jobs.** The skill is named `copilot-value-hub` (it was `delivery-data`; Mohamed chose the rename on 10 Dec, following the Agent Skills guides: one name for both jobs, no generic words). `SKILL.md` is a short index with the rules both jobs share; each job's steps are in `references/` (`delivery-file.md`, `my-files.md`) and its script in `scripts/`, so the agent reads only the job asked for. The site serves it as one zip, `copilot-value-hub.zip`, offered on `/me`, `/team` and `/project` with the same words.
- **Gathering** (`scripts/gather-my-files.mjs`, Node 18+, no packages) writes into `~/copilot-value-hub-data/me/`, a subfolder of the kit's one folder, so picking it never takes the delivery file or the git history copies:
  - It runs `npx -y @rajbos/ai-engineering-fluency fluency --json` (Node 22.14+) and keeps the output as `fluency-<computer>.json`: one file per computer, so a rerun replaces it and never counts twice.
  - Only after the person says yes, it reads the top of one folder they name (usually Downloads) and copies their profile files and a usage export, told apart by what is inside them, never by name. With `--handle`, a profile file with another handle (a colleague's, sent to a lead) stays where it is. Team packs always stay: they hold other people's answers.
  - It says that the usage export needs an org admin, and never tries to get it another way. It prints file kinds and counts only.
- **"Load my files" on `/me`** takes the whole folder in one pick and sorts every file by its content. Hidden folders, CSV files and team packs are left out and named in one message. The newest profile file opens through the same checks as "Open your profile file" (the saved handle, or "Is this you?", ADR-0010); older files of the same profile (same id or handle) add their results; anyone else's are skipped and counted. AI Fluency files and usage exports load as their own buttons load them, through the same readers (ADR-0042). The button sits in "Your files", after the answer, in the same place in every state; that card names each file with one button per row for one file at a time, and the cards above only show what the files fill (decision 211).
- Everything stays in memory (ADR-0022). Nothing new is stored in the browser.

## Consequences
- A first visit with the kit is: ask the agent once, pick one folder.
- The AI Fluency command fetches its latest version each run, as the hub's own instructions already say; pinning it waits for the skills repo (Backlog).
- People who installed the kit as `delivery-data` unzip it again and delete the old folder; their settings stay in `~/copilot-value-hub-data/`.
- Files and data and `/me` both take usage and profile files; B5 joins them (Backlog).

## Alternatives considered
- **A second skill** for `/me`: two installs and two descriptions to keep apart; one skill with one file per job gives the same focus.
- **One `SKILL.md` with both jobs**: the agent would read both jobs' steps every time.
- **A new package format** (one file holding all of a person's files): another format to read and keep; a plain folder needs nothing new (decision 183).
- **Copying every profile file found**: a lead's Downloads holds colleagues' files; `--handle` keeps them out, and the page checks again.
