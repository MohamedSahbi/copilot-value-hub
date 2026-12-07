# ADR-0034: Wording-only edits of accepted ADRs

- **Status:** Accepted (Mohamed, 7 Dec 2026), amends ADR-0001
- **Date:** 2026-12-07
- **Tags:** process, agents
- **Decision log:** items 68, 76

## Context
ADR-0001 says accepted ADRs are not rewritten: a changed decision gets a new ADR that supersedes the old one. In PR #24 the owner asked to reword one sentence of ADR-0025 ("employer" to "no real company names or real people's data") without changing what it decides (decision 68). A whole superseding ADR for a sentence is heavy, and it leaves two ADRs that say the same thing.

## Decision
- An accepted ADR may be edited in place **only** when the edit changes wording, not the decision: a clearer or more neutral sentence, a typo, a broken link, an outdated name of a file or tool.
- Three conditions, all needed: what the ADR allows, requires or chooses stays the same; the owner approves the edit; the decision log records it with the ADR number.
- Anything that changes what is allowed, required or chosen is not wording-only: it still needs a new ADR that supersedes the old one (ADR-0001).
- The `decision-check` skill (step 7) and the reviewer apply this rule; when unsure, treat the edit as a change of decision.
- An ADR that another ADR amends keeps its status and names the amending ADR on its status line, for example "Accepted, amended by ADR-0034" (ADR-0001's status values have no "amended"). Changing that status line is itself a wording-only edit.

## Consequences
- Small fixes stay small, and every ADR still says exactly what was decided.
- The decision log is where an in-place edit can be traced; git history shows the exact words.

## Alternatives considered
- Never edit, always supersede (ADR-0001 as written): rejected for wording-only fixes, too heavy and noisy.
- A rule in the skill only, without an ADR: rejected, the skill and ADR-0001 would contradict each other.
