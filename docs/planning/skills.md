# Skills

Rule: skills belong to this Claude project and are loaded **only when a step needs them**. No bulk install into the repo or account.

| Skill | Source | Licence | Status / when |
|---|---|---|---|
| grill-me | adapted from `mattpocock/skills` (`skills/productivity/grilling`) | MIT | Saved to Mohamed's Claude account; used in step 2 |
| architecture (ADRs), system-design | Anthropic Engineering plugin (`anthropics/knowledge-work-plugins/engineering`) | Apache-2.0 | Suggested; for step 3 |
| analyze, statistical-analysis, validate-data, build-dashboard | Anthropic Data plugin (`anthropics/knowledge-work-plugins/data`) | Apache-2.0 | Suggested; for the value model and charts |
| copilot-usage-metrics | `github/awesome-copilot` | MIT | Only if needed |
| acreadiness-assess, ai-ready | `github/awesome-copilot` | MIT | Only if needed (repo AI readiness) |
| create-architectural-decision-record, git-commit | `github/awesome-copilot` | MIT | Only if needed |
| impeccable (UI/UX: critique, audit, polish, harden, clarify) | `pbakaus/impeccable`, install with `npx impeccable install` | Apache-2.0 | Proposed; install when UI work starts |
| accessibility-review, ux-copy | Anthropic Design plugin | Apache-2.0 | Optional complement |
| Copilot value model | to be written (nothing on the market) | MIT | Step 3, only if still needed |

## From Mohamed's own metrics portal repo
`MohamedSahbi/github-copilot-enterprise-usage-metrics` (`.github/skills`, `.github/agents`). Its decisions live in one `docs/architecture/decision-record.md` with D-numbered rows, checked by `decision-check`.

| Reuse candidate | Why |
|---|---|
| decision-check, system-design | ADR work (step 3) |
| report-bug, receiving-review, systematic-debugging, ui-verify (adapted) | When coding starts |
| agents: planner, spec-reviewer, tester, security-reviewer | When coding starts |
| Not relevant: terraform-conventions, azure-sql-design, ingestion-backfill-replay, upstream-bump-review, add-optional-module, config-placement | Portal-specific backend |

