# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Developers** who use GitHub Copilot, assessing themselves every few weeks to see where they stand and get tips to grow. They are wary of being measured, so they need to see who sees their answers before they share anything.
- **Team leads and engineering managers** who gather their team's profile files in a Circle, read the Team board and decide what to invest in next (coaching, repo instructions, credits, practice time).
- **Department leads, VPs and directors** who roll several teams up and need numbers that hold up in front of finance.
- Only these three audiences. Works councils and privacy officers are not users; the privacy pack (ADR-0020) supports adoption but no screen is designed for them.

## Product Purpose

Map what an organisation invests in GitHub Copilot (licences, AI credits, training, practice time) to the value people get from it, along one chain: Investment → Adoption → Depth → Output → Outcome, with an Experience lens on how people feel. Success: a lead can say where to invest next and why, and developers trust the tool enough to share honestly.

## Positioning

- A value and progress board, never a spend or punishment board (ADR-0035).
- A coaching tool, never a performance appraisal (ADR-0019).
- Everything runs in the browser; the maintainer never hosts anyone's data (ADR-0006). Teams share files in a Circle instead of uploading to a service.
- Every number says where it comes from and how sure it is (Solid, Measured, Estimated), and ROI is always a range (ADR-0004, ADR-0029).
- Numbers never stand alone: people's own words and context sit beside them.
- Works for every team, whatever the repo host: it reads the editor-side data (usage export, AI Engineering Fluency), not only GitHub PRs.

## Operating Context

- Reassessment every 6 weeks by default (ADR-0012). History lives in team pack files the lead keeps.
- Files: the developer's profile file, the lead's team pack, GitHub's Copilot usage metrics export (NDJSON), the AI Engineering Fluency CLI export.
- Used on a laptop, alone at a desk or shared on screen in a team retro. A developer may open it in a 1:1 to show their own progress. It is a coaching, growth and ROI board, never a review of a person.
- Public try-out site, or self-hosted by a company with its own storage (ADR-0007, ADR-0009).

## Capabilities and Constraints

- Static React site; no server, no network calls except GoatCounter on the public build (ADR-0024).
- Data stays in memory; the browser keeps only the handle and preferences (ADR-0022).
- Circle settings that decide what people see belong to the organisation, and are told openly to members (decision 45).
- English first, ready for translation (ADR-0023).
- Terms: Circle, team level / each person, profile file, team pack, perspectives, Fluency stages (Skeptic, Explorer, Collaborator, Strategist).

## Brand Commitments

- Name: Copilot Value Hub; may become tool-neutral later (decision 42).
- Community-built and independent: "not an official GitHub product". No GitHub or Microsoft branding.
- Voice: plain, kind, short sentences; never blaming; explains every number.

## Evidence on Hand

- Sample data is synthetic (fictional departments and people). No real customers, testimonials, benchmarks or case studies exist; none may be invented (ADR-0025).

## Product Principles

1. Coach, don't judge: every screen helps someone improve, none ranks people.
2. Show the source and the confidence of every number.
3. Numbers sit next to people's words and context.
4. Privacy is chosen openly, before anyone shares.
5. Useful with the least data; richer with each file added.

## Accessibility & Inclusion

WCAG 2.1 AA: every tab is scanned with axe-core in CI; charts have text alternatives; colour is never the only signal.
