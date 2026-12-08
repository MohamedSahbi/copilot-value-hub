# ADR-0040: Cost view is hidden by default

- **Status:** Proposed
- **Date:** 2026-12-08
- **Tags:** privacy, metrics
- **Decision log:** items 110, 111, 123
- **Relates to:** ADR-0010, ADR-0015, ADR-0032

## Context
Some leaders want cost figures. If the portal hides them, people build their own, usually wrong, and blame follows (talk S1: half of the top credit users interviewed were not innovators). Today the "Costs per team" section switch (decision 82) is on by default.

## Decision
- INV-01 to INV-06 show only when a Circle turns the cost view on. The existing "Costs per team" switch in Settings becomes this switch, and its default changes to off. Members are told openly ("Your lead can see cost for this team").
- Cost shows only for scopes at or above the floor; never per person, never a list of heavy users; INV-05's p90 is hidden under 5 people, and a cost tile for a group of one person is hidden, whatever the floor (a Circle can lower its floor to 1, ADR-0044).
- Each cost tile sits beside its value pair and carries its formula and label.
- A developer can always see their own credits by model, privately.
- INV-04's fact also appears, without cost, as the first step of ADO-01 ("people with access who haven't started yet").
- No project budget KPI: AI budgets stay in GitHub billing.
- While the cost view is off, team packs carry no costs (Backlog item from PR #27).

## Consequences
- No second setting: one switch, a new default, and a line for members.
- The VP board shows a cost line only when it is on.

## Alternatives considered
- Always visible: rejected, it turns the portal into a spend board.
- Never available: rejected, the formulas would move to spreadsheets.
- A new switch next to "Costs per team": rejected, two settings for one idea.
