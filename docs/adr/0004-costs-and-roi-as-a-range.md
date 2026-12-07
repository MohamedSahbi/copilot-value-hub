# ADR-0004: Cost inputs, and ROI shown as a range with a confidence label

- **Status:** Accepted
- **Date:** 2026-12-07
- **Tags:** value, cost, roi
- **Decision log:** items 2, 8

## Context
Leaders want an ROI, but much of the outcome data is self-reported.

## Decision
- **Four cost inputs:** licence price, AI credits, training hours, practice time. In v1 all four can be typed in.
- Later: licence prices prefilled from a data file in the repo built from GitHub's public pricing (with currency), overridable; credits read from the GitHub usage export (`ai_credits_used`).
- **ROI is a range** (low, expected, high) with a confidence label per input: *solid* (seats, credits), *estimated* (self-reported time saved), *measured* (PR data, where it exists).
- Never one money number from self-reported data alone.

## Consequences
- Honest numbers that hold up in front of finance.
- The UI needs a clear way to show ranges and confidence.

## Alternatives considered
- A single currency ROI: rejected for v1 data quality.
