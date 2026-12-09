# GitHub's Copilot impact dashboard and this tool

Checked 9 Dec 2026, from GitHub's changelog and an organisation's own dashboard (numbers not kept). Question: where do we overlap, and what can we reuse instead of building it again?

## What GitHub shows

Organisation and enterprise level only, for people with "View Copilot Metrics". Copilot only.

| Section | What it shows |
|---|---|
| Adoption cohorts | Chat-first users (GitHub's "No Cohort"), Phase 1 code-first, Phase 2 agent-first, Phase 3 multi-agent: users, share, PRs per user per month, median PR merge time |
| Agent adoption | % of engaged users per feature (chat, completion, agent edit, code review passive and active, cloud agent, CLI, VS Code Agents window, Copilot app) |
| Adoption multiplier | Engaged users vs chat-first users: PRs per user per month, time to merge |
| Potential return on investment | Pick an average developer cost ($130k to $350k); cost per developer per month (from AI credits) and % of payroll, phases 0-1 vs 2-3 |
| Engagement trends | Cohort mix and merged PRs per month, last 6 months |
| Industry comparison | Opt-in benchmark by size and industry: share of agent-first users, PR merge rate. Not in the API or exports |
| Next steps | Recommendations to move people from phase 1 to 3; link to the usage metrics API for team-level dashboards |

Its cohort counts include everyone active in the 28 days, so they can be higher than the API and the NDJSON export (GitHub changelog, 7 Aug 2026).

## Where we overlap

| Ours | GitHub's | Verdict |
|---|---|---|
| DEP-01 phase distribution, organisation level, Copilot only | Adoption cohorts, cohort mix | Same data. Link to GitHub; don't rebuild |
| OUT-01 by phase cohort (organisation level) | Cohort cards, adoption multiplier | Same source (`totals_by_ai_adoption_phase`). Link to GitHub |
| DEP-02 surface breadth, feature use | Agent adoption | Close. We read the same `totals_by_feature` |
| Break-even and ROI on `/value` | Potential return on investment | Partly: GitHub counts AI credits only and assumes agent-first adds output |
| Playbook cards | Recommendations | Link to GitHub's for Copilot phases |
| Industry benchmarks (Backlog) | Industry comparison | GitHub's needs many companies and a backend we won't run. Mohamed to decide whether to drop ours |

## What GitHub leaves out (why this tool exists)

- Teams and Circles: GitHub stops at the organisation; teams need the API.
- The developer's own view (`/me`) and the self-assessment: GitHub's dashboard is for admins.
- Tools other than Copilot.
- Quality and baseline: change failure rate, rework, lead time against the team's own starting point. GitHub shows throughput and merge time only.
- Experience: time saved, learning time, value stories.
- Full investment: training, enablement time, seats, other tools. GitHub counts AI credits.
- Correlation stated as such: deeper users choose themselves; GitHub's "multiplier" reads as cause.

## What we reuse

1. Link to GitHub's dashboard wherever we would show the same organisation-level Copilot number.
2. GitHub's cohort and feature names in "show in GitHub's terms" (B2) and the mapping (A0).
3. The developer-cost picker as a quick start for the cost view when no costs are typed.
4. GitHub's recommendations, linked from playbook cards for Copilot phases.
