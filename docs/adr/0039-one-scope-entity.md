# ADR-0039: One Scope entity; a project is repos plus a roster

- **Status:** Accepted
- **Date:** 2026-12-08
- **Tags:** data model, projects
- **Decision log:** items 108, 109
- **Relates to:** ADR-0008, ADR-0013, ADR-0033

## Context
Leads think in teams, project leads in projects with their own AI budgets, VPs in departments. GitHub attributes AI credits to the user who triggered them (or the organisation that granted the licence), never to a repository, and cost centers are charged by their users.

## Decision
- Add `Scope { id, kind: team | project | department, members, repos, parent?, baseline? }`. Every KPI is a function of (scope, window).
- A team is today's Circle; a department is a parent of teams (ADR-0013).
- A project is a set of repos plus a roster typed by the project lead. Delivery KPIs come from the repos; credits come from the roster as a range: low = members on no other roster, high = all members, expected = each member's credits divided by their number of projects.
- Project credits are Estimated, and Solid only when the project is one GitHub cost center. The board says "credits of people working here", never "spent in this project".

## Consequences
- Team packs and the data model carry scopes.
- Many small projects fall under the Circle's minimum team size (ADR-0044) and show an empty state that says how many people they need.
- Exact per-repo credits from local telemetry stay a possible opt-in later.

## Alternatives considered
- Credits per repo from billing: impossible, the billing report has no repo column.
- A project as repos only, with no credits: kept as the default view; credits are an optional context line.
