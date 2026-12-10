# ADR-0051: Review time and PR size over 4 weeks are the median of weekly medians

- **Status:** Accepted
- **Date:** 2026-12-10
- **Tags:** metrics
- **Decision log:** item 192
- **Relates to:** ADR-0029, ADR-0050; spec V-07

## Context
The delivery file has one row per team and week, each with that week's median and p90. With per-repo rows (decision 194) the same rule takes the median over every repo's weekly values. OUT-03 and OUT-04 cover 4 weeks. V-07 asked whether a median of the weekly (or daily) medians is good enough, or whether weeks should be weighted by their merged PRs.

## Decision
- The 4-week value is the plain median of the weekly medians, and the p90 the median of the weekly p90s: "the typical week".
- Weeks are not weighted by merged PRs.

## Why
A simulation compared both with the true 4-week median: 2,000 runs per case, review times drawn from a log-normal distribution (median about 6 hours, σ = 1), each week's level varied by ±30%, the holiday case with one week of 3 PRs at about 30 hours:

| Weeks | Plain median of weekly medians | Weighted by merged PRs |
|---|---|---|
| Steady, 20–30 PRs a week | 7% off | 12% off |
| Uneven, 3–50 PRs a week | 10% off | 9% off |
| One quiet holiday week | 17% off | 10% off |

With only 4 values, a weighted median jumps to one week's value. Weighting wins when weeks are uneven or one week is very different, and loses when weeks are steady, which is the usual case for a team; neither is clearly better. Neither is exact, the plain median is simpler to explain, and the board says how many PRs the 4 weeks hold. An exact 4-week median would need person-level PR rows, which the file never holds.

## Consequences
- OUT-03's caption reads "median of weekly medians" for the delivery file; GitHub's daily repository report keeps "median of daily medians".
- If a team's weeks vary a lot, the number can be off by up to about a fifth; the 20-PR rule keeps the worst cases out.

## Alternatives considered
- Weighted by merged PRs: better in uneven weeks, worse in steady ones (table above); not worth a harder explanation.
- The script writes 4-week rows too: rejected, it breaks the team-week grain (spec section 2).
