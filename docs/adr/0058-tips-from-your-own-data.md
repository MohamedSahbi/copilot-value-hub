# ADR-0058: Tips on `/me` come from your own answers and files, and say which one picked them

- **Status:** Accepted
- **Date:** 2026-12-11
- **Tags:** content, growth, data, ux
- **Decision log:** items 220 to 222
- **Relates to:** amends ADR-0017 (tips in the repo), follows ADR-0057 (the 42 questions go), ADR-0022 (ticks in the profile file), ADR-0010 (who sees your answers)

## Context
`/me` had two tip systems: the result's two fixed tips per quadrant, and the old growth plan in Profile & tips, whose rules read the 42 old answers that are no longer asked (ADR-0057). Mohamed wants choices backed by data and the KPI research, not by what old code read.

## Decision
- One **Your tips** card on `/me`. Each tip has a rule on what `/me` has: the 14 answers, the "More questions" answers, the usage export (canonical usage days, latest 28) and the AI Fluency file. `src/data/tips.ts` holds the rules.
- **Files win over answers.** When the usage export can tell (agent mode, cloud agent, code review, CLI), the answer to the same question is not used.
- **Each tip says what picked it**: "Usage export", "Your answer", "More questions" or "AI Fluency file", with the value.
- **The result's next steps** (spec section 7) join the list as tips with rules on the fundamentals answers (small PRs, tests that catch a wrong answer, reviewing an AI-assisted PR with a colleague) and the lead result (share a skill, agents in parallel). A tip that suits the result also fires one step higher ("Weekly", "Often true"), so every result gets next steps.
- **Order:** tips that suit the result, then those that fit the weekly learning time (EXP-04). Three show, one in a month that wasn't typical.
- The credit-check tip goes: no data can trigger it, and credits are a signal, not a target.
- **Look** (Mohamed's pick from three pictures, 11 Dec): layout A, short rows with a Done tick and the reason; a tip's steps, check and docs link open in a dialog (from layout C).
- "Done" and "Not for me" stay in the profile file (`tipMarks`), editable only on your own profile, never in a team pack.
- The old Self-assessment and Profile & tips tabs leave `/explore`. Invite links open `/me`, which says who sees your answers when a Circle is set (ADR-0010).

## Consequences
- `/explore` no longer opens one person's profile: the Team board lists names at "each person" level, and Files & data lists profiles.
- The wellbeing note and the optional work email were on the old views only. They wait for a decision (Backlog).
- Leads' playbook cards point to the tip by title in Your tips on `/me`.

## Alternatives considered
- **The growth plan's step cards** (layout B): every step shown, about twice as tall; picked by mistake, then withdrawn.
- **One tip in focus** (layout C) alone: hides why the other tips are there. Its dialog for the steps was kept.
- **Keep the quadrant tips as fixed text**: they ignore the data a person loaded.
