# GitHub's Copilot impact dashboard and this tool

Checked 9 Dec 2026, from GitHub's changelog (links below) and an organisation's own dashboard (numbers not kept). Question: where do we overlap, and what can we reuse instead of building it again?

## What GitHub shows

Organisation and enterprise level only, for people with "View Copilot Metrics". Copilot only.

| Section | What it shows |
|---|---|
| Adoption cohorts | Chat-first users (active, but no phase-qualifying feature on 2 days in 28; still `No Cohort` in the API, which also holds people not engaged at all), Phase 1 code-first, Phase 2 agent-first, Phase 3 multi-agent: users, share, PRs per user per month, median PR merge time |
| Agent adoption | % of engaged users per feature (chat, completion, agent edit, code review passive and active, cloud agent, CLI, VS Code Agents window, Copilot app) |
| Adoption multiplier | Engaged users vs chat-first users: PRs per user per month, time to merge |
| Potential return on investment | Pick an average developer cost ($130k to $350k); cost per developer per month (from AI credits) and % of payroll, GitHub phases 0-1 vs 2-3 |
| Engagement trends | Cohort mix and merged PRs per month, last 6 months |
| Industry comparison | Opt-in benchmark by size and industry: share of agent-first users, PR merge rate. Not in the API or exports |
| Next steps | Recommendations to move people from phase 1 to 3 (on 9 Dec: turn on Copilot CLI, cloud agent and code review, each ticked once on); link to the usage metrics API for team-level dashboards |

Its cohort counts include everyone active in the 28 days, so they can be higher than the API and the NDJSON export ([changelog, 7 Aug 2026](https://github.blog/changelog/2026-08-07-copilot-impact-dashboard-adds-a-return-on-investment-section)).

## Where we overlap

| Ours | GitHub's | Verdict |
|---|---|---|
| DEP-01 phase distribution, organisation level, Copilot only | Adoption cohorts, cohort mix | Overlaps for Copilot at organisation level. Ours stays: five phases (GitHub's Phase 1 splits into Assist and Pair), per team, median, movement since baseline. Link to GitHub's dashboard beside it as the vendor view |
| OUT-01 by phase cohort (organisation level) | Cohort cards, adoption multiplier | Same source (`totals_by_ai_adoption_phase`), but GitHub's counts differ (see above). Ours stays, against baseline and labelled a correlation; link to GitHub beside it |
| DEP-02 surface breadth, feature use | Agent adoption | Close. We read the same `totals_by_feature` |
| Break-even and ROI on `/value` | Potential return on investment | Partly: GitHub counts AI credits only and assumes agent-first adds output |
| Playbook cards | Recommendations | Link GitHub's as further reading; our cards keep "diagnostic, never a target" |
| Industry benchmarks (Backlog) | Industry comparison | GitHub's needs many companies and a backend we won't run. Removed from our Backlog (Mohamed, 9 Dec): we log nothing, so we have no peer data. Dated, published figures stay as evidence beside a KPI (ADR-0038) |

## What GitHub leaves out (why this tool exists)

- Repos outside GitHub: an organisation on Azure Repos or Bitbucket sees 0 PRs in every GitHub tile. Our outcome import kit (O1) covers them.
- Teams and Circles: GitHub stops at the organisation; teams need the API.
- The developer's own view (`/me`) and the self-assessment: GitHub's dashboard is for admins.
- Tools other than Copilot.
- Quality and baseline: change failure rate, rework, lead time against the team's own starting point. GitHub shows throughput and merge time only.
- Experience: time saved, learning time, value stories.
- Full investment: training, enablement time, seats, other tools. GitHub counts AI credits.
- Correlation stated as such: deeper users choose themselves; GitHub's "multiplier" reads as cause.

## What we reuse

1. Link to GitHub's dashboard beside our organisation-level Copilot phase and throughput views, as the vendor view. Mohamed (9 Dec): keep ours; if they turn out far from GitHub's, fix the number or drop ours and refer to GitHub's dashboard.
2. GitHub's current cohort names, exactly as the dashboard shows them (Chat-first users, Phase 1 Code-first, Phase 2 Agent-first, Phase 3 Multi-agent), wherever we show GitHub's phases: "show in GitHub's terms" (B2), "How GitHub classifies you" (B1) and the mapping (A0b). Our five phase names stay (Mohamed, 9 Dec).
3. The developer-cost picker as a quick start for the hourly cost that ROI and break-even already need (annual cost ÷ working hours), after D-04: the chosen band shown and labelled Estimated, never prefilled silently (ADR-0004).
4. GitHub's recommendations as tips for people who use GitHub Copilot, labelled "From GitHub", in our words with a link, next to our own tips (Mohamed, 9 Dec). Its team rollout guide ([drive team agentic adoption](https://docs.github.com/en/enterprise-cloud@latest/copilot/tutorials/roll-out-at-scale/enable-developers/drive-team-agentic-adoption)) fits the team playbook cards.

## Sources

- [New Copilot usage metrics impact dashboard](https://github.blog/changelog/2026-07-22-new-copilot-usage-metrics-impact-dashboard) (22 Jul 2026)
- [Impact dashboard adds a return on investment section](https://github.blog/changelog/2026-08-07-copilot-impact-dashboard-adds-a-return-on-investment-section) (7 Aug 2026)
- [Impact dashboard now shows feature engagement](https://github.blog/changelog/2026-09-14-copilot-impact-dashboard-now-shows-feature-engagement) (14 Sep 2026)
- [Industry comparisons in the impact dashboard](https://github.blog/changelog/2026-10-22-industry-comparisons-in-the-copilot-impact-dashboard) (22 Oct 2026)
- [Impact dashboard adds chat and VS Code agent usage](https://github.blog/changelog/2026-11-06-copilot-impact-dashboard-adds-chat-and-vs-code-agent-usage) (6 Nov 2026)
