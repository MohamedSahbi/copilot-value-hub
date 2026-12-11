# ADR-0057: `/me` asks what the KPIs need and four questions of context; the 42 questions go

- **Status:** Accepted
- **Date:** 2026-12-11
- **Tags:** data, ux, privacy
- **Decision log:** items 217 to 219
- **Relates to:** amends ADR-0016 (versioned question bank), ADR-0029 (metric definitions), ADR-0037 (`/me`), ADR-0042 (canonical rows)

## Context
Two question sets asked people twice: `/me`'s 14 questions (spec section 7) and the old Self-assessment's 42 (ADR-0016). B5a joins Profile & tips and the full self-assessment into `/me`. Mohamed (11 Dec): "we need to follow the KPIs research … if that means get rid of the 42 questions, let it be … better to be based on data". Of the 28 KPIs (`docs/metric-definitions.md`, Part 3), only four need a person's own answer: EXP-01 time saved, EXP-02 safe to experiment, EXP-03 AI management time, EXP-04 protected learning time. The rest come from the usage export, the AI Fluency file, billing, the delivery file or value stories.

## Decision
- `/me` asks the 14 questions and, in a **More questions** card, those four: time saved (`d1`, with "About how many?" `d1x` above 8 hours, unchanged so `/value`'s return reads it as before), and the new `exp2`, `exp3` and `exp4` (`src/data/more-questions.ts`).
- Then four about the person's situation, so numbers sit next to people's words and context (PRODUCT.md principle 3, DESIGN.md): "Was last month typical for you?" (`c2`, asked of everyone: a light month is not read as a gap), and, optional, "What would help most?" (`needs`), "Biggest win with Copilot recently" (`win`) and "Biggest frustration" (`pain`). Same ids as before. Mohamed picked this (option B) from pictures of 4, 4 + 4 and about 16 questions.
- The answers go in the person's own profile file. Team views read them only as counts from 5 people (the KPIs' minimum), and people's words without their name.
- Question bank 3 records this and words quick question 6 positively (Q2, F4). Profiles with older answers still load and read as before; nothing new asks the other questions.
- Layout A (one page, top to bottom; Mohamed's pick from three mockups, 11 Dec): the result, tips, phase and goal, AI Fluency file, More questions, Your files, Keep your result.

## Consequences
- The old Self-assessment form, its pillar scores and the views that read them (`/explore`'s Team board, Investment, value chain lens, voices, the growth plan's conditions) get no new answers. B5a PR 2 rewires the tips to the 14 answers and the files and removes the form; B5b and B5c retire the views.
- `/team` and `/value` can count EXP-02 to EXP-04 from team packs (B5b).

## Alternatives considered
- **Only the 4 KPI questions** (option A): shortest, but leads lose people's words, the light-month context and what people say would help.
- **About 16 questions the old views read** (option C; recommended first, then withdrawn): confidence, trust, flow, stars, training and goals repeat EXP-02 to EXP-04 or the data.
- **Keep all 42 as "more questions"**: long, and most repeat the usage export or the 14.
