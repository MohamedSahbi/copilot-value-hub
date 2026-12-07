# Value model

## Chain
1. **Investment:** licences, premium credits, training hours, practice time
2. **Adoption:** active vs paid seats, features used
3. **Depth:** Fluency stage, agent use, skills and MCP use
4. **Output:** AI-added lines, agent tasks, credits per output
5. **Outcome:** self-reported time saved and quality; PR flow where GitHub PRs exist

**Experience lens** across all steps: confidence, frustration, trust in output, wellbeing.

## Data sources
| Source | Covers | Works for |
|---|---|---|
| Assessment (self-reported) | Outcome, Experience, training, practice | Everyone |
| GitHub usage metrics NDJSON | `ai_credits_used`, lines suggested/added, agent/chat/CLI flags, skills/MCP/custom agent use, `ai_adoption_phase`, `pull_requests` | Everyone with Copilot; `pull_requests` only for GitHub-hosted repos (to verify) |
| AI Engineering Fluency CLI (`fluency --json`) | Sessions, stages, agent/plan turns, tool and MCP calls, edits right first time | Everyone, per machine, 30 days |

Field reference: https://docs.github.com/en/copilot/reference/copilot-usage-metrics/metrics-api-fields

## Charts that combine data
- Training hours vs change in Fluency stage (did training pay off?)
- Credits vs output (spending well?)
- Paid vs active seats (idle seats = pure loss; the most solid ROI number)

## ROI
A range with a confidence label, never one money number from self-reported data alone.
