# ADR-0046: Passive code review counts toward Delegate, as GitHub counts it

- **Status:** Accepted
- **Date:** 2026-12-08
- **Tags:** metrics, multi-tool
- **Decision log:** items 145, 149
- **Relates to:** ADR-0043

## Context
The spec's phase rules (`docs/specs/boards-and-kpis.md` section 4) said passive Copilot code review never counts toward a phase, because Copilot reviews a pull request without the author asking. GitHub's AI adoption phases count active and passive code review as one Phase 2 surface. With our rule, everyone whose PRs are reviewed automatically shows up as a difference from GitHub.

Mohamed (8 Dec): passive code review is delegated work. Someone chose to have Copilot review every pull request, the same way this repository runs its reviewer agent on every PR. Delegation that has become routine is the next phase of AI use, not the absence of it.

## Decision
- Active and passive code review are **one** Delegate feature, as GitHub counts them. It is engaged when either was used on 2 or more distinct days in 28, counting the days of both together.
- Together they count once: code review plus one other Delegate feature (Copilot CLI or the cloud agent) is Orchestrate; active and passive review alone stay Delegate.
- The canonical surfaces stay apart (`code_review_active`, `code_review_passive`), so a later mapping can treat them differently without re-reading files.

## Consequences
- Fewer differences from GitHub's phases. P-09 now expects 3 Delegate (20 days of passive review).
- Spec section 4's rule "`code_review_passive` never counts" is replaced by this ADR.
- A developer whose team turned on automatic review moves up to Delegate without doing anything themselves. The phase describes how the team's work is handed to AI, read with Outcome and Experience KPIs as ADR-0043 says.

## Alternatives considered
- Keep passive review out: rejected by Mohamed; it hides delegation that teams chose on purpose and creates differences from GitHub for no gain.
