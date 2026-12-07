# ADR-0003: Value is shown as a five-step chain with an Experience lens

- **Status:** Accepted
- **Date:** 2026-12-07
- **Tags:** value, analytics, charts
- **Decision log:** items 1, 8, 15

## Context
The goal is to map invested cost, training and resources to the value and output of GitHub Copilot. Teams use GitHub, Azure DevOps or Bitbucket; only some have PR data on GitHub. Numbers alone misread adoption, which is human.

## Decision
The board follows one chain:
1. **Investment:** licences, AI credits, training hours, practice time
2. **Adoption:** active vs paid seats, features used
3. **Depth:** Fluency stage, agent use, skills and MCP use
4. **Output:** AI-added lines, agent tasks, credits per output
5. **Outcome:** self-reported time saved and quality; PR flow where GitHub-hosted PRs exist

An **Experience lens** runs across all steps: confidence, frustration, trust in AI output, and the wellbeing nudge (local to the developer only).

Charts combine steps, for example: training hours vs change in Fluency stage; credits vs output; paid vs active seats. See `docs/planning/value-model.md`.

## Consequences
- Every team gets value views from the editor-side data (NDJSON, Fluency), whatever their repo host.
- Outcome data is weakest; it is labelled as such (ADR-0004).

## Alternatives considered
- One ROI score: rejected, it hides weak inputs.
- Repo-host PR metrics as the main signal: rejected, excludes Azure DevOps and Bitbucket teams.
