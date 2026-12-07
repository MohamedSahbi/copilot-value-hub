# Metric definitions

Status: **draft for review** (step 4). Every number the app computes is defined here (ADR-0029). The app's "How this is calculated" panels use the same words. A metric is not added to the app without a row here.

## How to read this

**Sources**
- **Self-reported**: the Self-assessment answers. Always present (ADR-0005).
- **Usage export**: GitHub's per-user Copilot usage metrics, NDJSON, one line per person per day. Optional. Field names follow GitHub's [metrics API fields](https://docs.github.com/en/copilot/reference/copilot-usage-metrics/metrics-api-fields).
- **Fluency**: the AI Engineering Fluency CLI export (`fluency --json`), one per machine, last 30 days. Optional.
- **Typed in**: numbers the lead types on the Investment page (costs, seats). Kept in memory and in the team pack only.

**Confidence labels** (ADR-0004). A number takes the label of its weakest input.
- **Solid**: counted, not estimated: typed-in costs and seats, credits from the usage export.
- **Measured**: recorded by a tool: usage export activity, Fluency counts and stages.
- **Estimated**: a person's own judgement: every Self-assessment answer, including time saved.

A separate **low confidence** label marks any group under 5 people (ADR-0032). It never hides anything.

**Group rules for every team or department number**
- People counted: `countedRecords` (leaves the lead out when they chose so, ADR-0033).
- Smallest group shown: the Circle's floor (ADR-0032), decided from all loaded profiles, never from the filters. At team level, a role filter needs 2 or more people.
- People without a file are left out of that file's numbers; they never count as zero.

---

## 1. Existing numbers (already in the app)

### Self-assessment scores

| Metric | Inputs | Formula | Source | Confidence |
|---|---|---|---|---|
| Answer score | One answer | Agree scale and stars: 1→0, 2→25, 3→50, 4→75, 5→100; reversed questions use 100 − score. Choice questions: fixed points per option (in the question bank). Tool checklist (a1): sum of the picked options' points ÷ 12 × 100, capped at 100. Unanswered and text questions: no score. | Self-reported | Estimated |
| Perspective (pillar) score, per person | Their answer scores in that perspective | Mean of the answered, scored questions in it, rounded. Switched-off perspectives and (when off) leader mindset questions are left out. | Self-reported | Estimated |
| Overall score, per person | Their perspective scores | Mean of the perspective scores they have, rounded | Self-reported | Estimated |
| Team or selection score, per perspective | People's perspective scores | Mean over the people who have that perspective, rounded. Shown only at or above the floor. | Self-reported | Estimated |
| Level | A score | Under 40 Needs support; 40–59 Developing; 60–79 Good; 80+ Great. Fixed lines chosen for this tool, not a benchmark. | Self-reported | Estimated |
| Since last time | This and the previous assessment under the same handle | This score − previous score, per perspective | Self-reported | Estimated |
| Team average on your own profile | Your team's scores | As team score; shown only when the team has max(2, floor) or more responses | Self-reported | Estimated |
| Top priorities | Selection scores | The three perspectives with the lowest selection score | Self-reported | Estimated |
| "Below 60" | People's perspective scores | Count of people whose own score is under 60 | Self-reported | Estimated |
| Most requested support | "What would help most?" | Count of people per option | Self-reported | Estimated |
| Fluency stage counts (board) | Self-rated stages f1–f6 (pre-filled from Fluency when attached, then confirmed) | Count of people per stage, per category. No score. | Self-reported | Estimated |
| Time saved per week (board) | d1 | Count of people per answer. Not turned into hours or money here (see ROI). | Self-reported | Estimated |
| Work context | c1, c2 | Low context = hands-on time a quarter or less, or a month that was admin-heavy, away or new. Count of people. Context, never a score. | Self-reported | Estimated |

### Usage export

| Metric | Inputs | Formula | Source | Confidence |
|---|---|---|---|---|
| Days in report | `day` per line | Distinct days with a line for that login | Usage export | Measured |
| Active days | `user_initiated_interaction_count`, `code_generation_activity_count`, `code_acceptance_activity_count`, `used_agent`, `used_chat`, `used_cli`, `used_copilot_app`, `used_copilot_cloud_agent` | Distinct days where any count > 0 or any of the flags is true (step 4 adds the CLI, app and cloud agent flags, so CLI-only users count as active) | Usage export | Measured |
| Interactions, code generations, acceptances | Same counts | Sum over the days | Usage export | Measured |
| Used agent / chat | `used_agent`, `used_chat` | True if true on any day | Usage export | Measured |
| Active people in a team | Matched people's active days | People with 1+ active day ÷ people matched to a usage line | Usage export | Measured |

### Investment quadrants

| Metric | Inputs | Formula | Source | Confidence |
|---|---|---|---|---|
| Usage (across) | With usage export: active people in a team. Without: Credits & usage scores | Active people ÷ matched people × 100; otherwise the team mean of the Credits & usage score | Usage export, or self-reported | Measured, or Estimated |
| Value (up) | Delivery value and Experience scores | Per person, the mean of the two; then the team mean | Self-reported | Estimated |
| Spread lines | Same, per person | Lowest to highest person in the team | Self-reported | Estimated |
| Quadrant | Usage, value | Split at 60 on both axes: Scale (high, high), Coach (high use, low value), Unblock (low use, high value), Check in (low, low). "Context first" replaces any low-use quadrant when half or more of the people who answered c1/c2 are low context. 60 is a fixed split for this tool, not a benchmark. | Mixed | Weakest input |

### Fluency

| Metric | Inputs | Formula | Source | Confidence |
|---|---|---|---|---|
| Stage per category, overall stage | The extension's own scoring | As in the file (Skeptic, Explorer, Collaborator, Strategist) | Fluency | Measured |
| Several machines (merge) | One file per machine | Counts add up. Each category takes the highest stage of any file. Rates are averaged, weighted by sessions. Distinct counts (tools, MCP servers, repos) take the highest file: a lower bound. Model and skill lists are joined. The files cover the same 30 days, so days cannot be told apart. | Fluency | Measured |
| Same file loaded twice | `generatedAt`, sessions, stages | Same values = same file, refused | Fluency | n/a |
| Model behaviour | Models per session, switch rate, distinct models | Model loyalist: one model, or under 15% of sessions switch. Model explorer: 40%+ switch, or 6+ models. Otherwise Mixed. None is better. | Fluency | Measured |
| Edits right first time | Edit turns, edit turns with no retry | No-retry edit turns ÷ all edit turns | Fluency | Measured |
| Team stage counts | People with a file | Count per stage; people without a file are not counted | Fluency | Measured |
| Repos with instructions | Each person's "x of y repos" | Sum of x over sum of y; a repo can be counted twice | Fluency | Measured |

### Circle

| Metric | Inputs | Formula | Source | Confidence |
|---|---|---|---|---|
| N of M direct reports shared | Reports list, loaded profiles | Reports with a loaded profile ÷ reports on the list | Typed in | Solid |
| Head count per team row | Counted profiles | Count | Self-reported | Solid |

---

## 2. New in step 4 (proposed, for review)

### Inputs the lead types in (Investment page, per Circle, per month)

| Input | Unit | Note |
|---|---|---|
| Paid seats | seats | Licences paid for this Circle |
| Licence price | money per seat per month | Prefilled later from public pricing (ADR-0004) |
| AI credits | money per credit, or a money total | With the usage export, credits are counted from `ai_credits_used` and only the price is typed |
| Training hours | hours in the period | Hours spent in training |
| Practice time | hours in the period | Protected practice hours |
| **Hourly cost** (proposed 5th input) | money per hour | Needed to turn hours (training, practice, time saved) into money. **Decision needed** |
| Currency | text label, for example EUR | Display only, no conversion |

Typed inputs live in memory and in the team pack, never in browser storage (ADR-0022).

### Investment (step 1 of the chain)

| Metric | Formula | Source | Confidence |
|---|---|---|---|
| Licence cost | Paid seats × licence price | Typed in | Solid |
| Credit cost | Σ `ai_credits_used` × price per credit; or the typed total | Usage export + typed, or typed | Solid |
| Training cost | Training hours × hourly cost | Typed in | Solid |
| Practice cost | Practice hours × hourly cost | Typed in | Solid |
| Total cost (C) | Sum of the four | Typed in | Solid |

### Adoption (step 2)

| Metric | Formula | Source | Confidence | Unlocked by |
|---|---|---|---|---|
| Active seats | Distinct matched logins with 1+ active day | Usage export | Measured | Usage export |
| Idle seats | max(0, paid seats − active seats) | Typed + export | Solid | Usage export and paid seats |
| Idle seat cost | Idle seats × licence price | Typed + export | Solid | Same |
| Features used | Share of people per feature: export flags (`used_agent`, `used_chat`, `used_cli`, `used_copilot_app`, `used_copilot_cloud_agent`, `used_copilot_code_review_active`) when loaded, else the a1 checklist | Export or self-reported | Measured or Estimated | Works with the assessment alone |

"Paid vs active seats" chart: one bar for paid, one for active, the gap labelled idle with its cost. If active > paid, say the export holds people outside this Circle's seats.

### Depth (step 3)

| Metric | Formula | Source | Confidence |
|---|---|---|---|
| Fluency stage per person | Fluency overall stage when attached; else the mean of the six self-rated stages (Skeptic 1 … Strategist 4) | Fluency or self-reported | Measured or Estimated |
| Change in Fluency stage | Latest − previous stage per person with 2 assessments under the same handle; team = mean of those people | Same | Same |
| Agent days share | Days with `used_agent` or cloud agent ÷ active days | Usage export | Measured |
| Skills, MCP, custom agents | Max over days of `distinct_skill_use_count`, `distinct_mcp_use_count`, `distinct_custom_agent_use_count` (a lower bound: days can overlap) | Usage export | Measured |

"Training hours vs change in Fluency stage" chart: one dot per team; across = training hours per person in the period; up = change in stage. Needs two assessments (load the previous team pack too). Unlocked by: the previous team pack, and training hours.

### Output (step 4)

| Metric | Formula | Source | Confidence |
|---|---|---|---|
| Lines added with Copilot | Σ `loc_added_sum` | Usage export | Measured |
| Acceptances | Σ `code_acceptance_activity_count` | Usage export | Measured |
| Credits per 100 lines added | Σ `ai_credits_used` ÷ Σ `loc_added_sum` × 100 | Usage export | Measured |

"Credits vs output" chart: one dot per team; across = credits per person; up = lines added per person. The panel says plainly: lines are activity, not value. Unlocked by: the usage export.

### Outcome (step 5)

| Metric | Formula | Source | Confidence |
|---|---|---|---|
| Hours saved per person per week (range) | From d1 bands, low / expected / high: None 0/0/0; under 1 h 0/0.5/1; 1–2 h 1/1.5/2; 2–4 h 2/3/4; 4–8 h 4/6/8; 8+ h 8/10/12 (12 is a cap, not a measure) | Self-reported | Estimated |
| AI PRs pass review | d3 answer distribution | Self-reported | Estimated |
| PR flow | `pull_requests` from the usage export, where repos are on GitHub | Usage export | Measured (**later**: the per-user fields need checking) |

### ROI (ADR-0004)

- People counted: those who shared a profile (no extrapolation to people who did not).
- Value, low / expected / high = Σ hours saved (low / expected / high) × 4.33 weeks per month × hourly cost.
- ROI = (value − C) ÷ C, for each of the three.
- Shown as a range, for example "−20% to +180%, expected +60%", labelled **Estimated** (time saved is self-reported). Never one money figure.
- Always shown next to it, both **Solid**:
  - **Break-even hours**: C ÷ (people × 4.33 × hourly cost) = hours each person must save per week to cover the cost; plus "N of M people report saving more than that".
  - **Idle seat cost** (when the export is loaded).
- Missing input: the panel says which one, and shows no ROI.

### Experience lens (across all steps)

Proposed new questions in the Experience section, **unscored** (they don't change the Experience score, so old and new assessments stay comparable; ADR-0016 needs a question bank version, see decisions):

| Lens | Question | Shown as |
|---|---|---|
| Confidence | "I feel confident using Copilot in my everyday work." | Answer distribution |
| Trust in output | "I trust Copilot's output enough to build on it after a normal review." Plus d3. | Answer distribution |
| Frustration | "Copilot often frustrates me (wrong answers, slow, gets in the way)." Plus the count of "Biggest frustration" comments. | Answer distribution |
| Flow | e2 (existing) | Answer distribution |
| Wellbeing | No stored answer. A private nudge on the developer's own profile when frustration is high or practice time is none. Never on the board (ADR-0003). | Text only |

Each chain chart has an Experience strip beside it (share agree / neutral / disagree for the lens that fits that step) and up to two Voices from the same selection, under the same floors. Counts, not averages.

---

## Out of this document
- Tips selection: see `src/data/tips.ts` and the "How tips are picked" panel (not a computed number).
