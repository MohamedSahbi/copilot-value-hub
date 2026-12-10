# ADR-0052: Default definitions for rework and new work

- **Status:** Accepted (Mohamed, 10 Dec 2026)
- **Date:** 2026-12-10
- **Tags:** metrics, outcomes
- **Decision log:** item 193
- **Relates to:** ADR-0050; spec V-06; KPIs OC-03, OC-05

## Context
V-06 asks how the delivery kit defines `rework_rate` (OC-03) and `share_new_work` (OC-05), given that teams tag work items differently. Neither can be counted from PRs alone: OC-03 needs line history, OC-05 needs work items (Azure Boards or Jira, decision 182 puts Jira later).

## Decision
- **`rework_rate`**, as OC-03 defines it: of the lines added by PRs merged in the week, the share changed or deleted again within 21 days, counted by git on the target branch. Git only, so it is the same for every team and needs no tags or override.
- **`share_new_work`**: completed work items whose type counts as new work ÷ all completed work items in the week. Default new-work types: `User Story`, `Product Backlog Item`, `Feature`, `Requirement` (Azure Boards' Agile, Scrum and CMMI processes) and `Story` (Jira). `Bug`, `Task`, `Issue` and the rest are other work. A team can name its own types or one tag in its settings, and the CSV says nothing about which.
- Both stay empty in the first version of the kit (O1) and come with the Boards and Jira step.

## Consequences
- A team that tags new work differently sets it once, in the settings file the skill keeps.

## Alternatives considered
- Reverted PRs as rework: simpler, but it is not what OC-03 measures.
- Tags only: every team would have to set it up first.
