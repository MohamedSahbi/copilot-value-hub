# Metric definitions

Every number the app computes is defined here (ADR-0029). The app's "How this is calculated" panels show the sentences in the "Definition" columns word for word: they live in `src/data/definitions.ts`, and a unit test fails when a sentence there is missing here. A metric is not added to the app without a row here.

Part 1 is in the app today (step 4a). Part 2 was agreed on 7 Dec 2026 (decisions 57–62) and is built in step 4b; its in-app wording is added to `src/data/definitions.ts` and this file then.

## How to read this

**Sources**
- **Self-reported**: the Self-assessment answers. Always present (ADR-0005).
- **Usage export**: GitHub's per-user Copilot usage metrics, NDJSON, one line per person per day. Optional. Field names follow GitHub's [metrics API fields](https://docs.github.com/en/copilot/reference/copilot-usage-metrics/metrics-api-fields).
- **Fluency**: the AI Engineering Fluency CLI export (`fluency --json`), one per machine, last 30 days. Optional.
- **Typed in**: numbers the lead types on the Investment page (costs, seats). Kept in memory and in the team pack only.
- **Loaded files**: counts of the profiles and files loaded on the page (head counts, responses).
- **This tool**: a fixed setting chosen for this tool, not a measurement.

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

| Metric | Inputs | Definition (as shown in the app) | Source | Confidence |
|---|---|---|---|---|
| Answer score | One answer | Every answer becomes 0–100. Agree scales and stars: 1 is 0, 2 is 25, 3 is 50, 4 is 75, 5 is 100; a reversed statement counts 100 minus that. Choice questions have fixed points per option. The tool checklist adds up its points out of 12, capped at 100. | Self-reported | Estimated |
| Perspective score, per person | Their answer scores in that perspective (leader mindset questions only when switched on) | A person's score for a perspective is the average of their answered questions in it. Switched-off perspectives are left out. | Self-reported | Estimated |
| Team or selection score | People's perspective scores; shown only at or above the floor | A team or selection score is the average of its people's scores. | Self-reported | Estimated |
| Level | A score | Levels: under 40 Needs support, 40–59 Developing, 60–79 Good, 80 and over Great. Fixed lines chosen for this tool, not a benchmark. | Self-reported | Estimated |
| Rounding | Scores | Person scores, team averages and the overall score are rounded to whole numbers; a team average is taken over its people's rounded scores. | Self-reported | Estimated |
| What the scores mean | All scores | Self-reported. It shows how people experience Copilot today, not how well they perform. | Self-reported | Estimated |
| Low confidence label | Group size (counted profiles) | Groups under 5 people are marked low confidence: one person's week moves the average a lot. The label never hides anything. | Loaded files | Solid |
| Since last time | This and the previous assessment under the same handle: this score minus the previous one | "Since last time" compares with your previous assessment under the same GitHub handle. | Self-reported | Estimated |
| Fair comparison | Since last time | The fairest comparison is you against your own next assessment. Colleagues have different work, roles and months. | Self-reported | Estimated |
| Top priorities | Selection scores | The three perspectives with the lowest average in the current selection. | Self-reported | Estimated |
| Below 60 | People's perspective scores | "Below 60" counts people whose own score is under 60, so you see if it is a few people or most of the team. | Self-reported | Estimated |
| Most requested support | "What would help most?" | Most requested support counts the "What would help most?" answers. | Self-reported | Estimated |
| Selection against everyone | Selection and all counted profiles | Average per perspective for the current selection, against everyone loaded in this board. Numbers: selection / everyone. | Self-reported | Estimated |
| Fluency stage counts (board) | Self-rated stages f1–f6 | How many people rate themselves at each stage, per category (pre-filled from their AI Fluency file when attached, then confirmed by them). Counted only, no score. Every stage is a normal place to be. | Self-reported | Estimated |
| Time saved per week (board) | d1 | Each person's own estimate, counted. On this panel it is not turned into hours or money: estimates vary with the kind of work and the week. | Self-reported | Estimated |

The overall score of a person is the average of their perspective scores. Team average on your own profile appears only when the team has max(2, floor) or more responses. Work context (c1, c2): low context means hands-on time a quarter or less, or a month that was admin-heavy, away or new; it is context, never a score.

### Usage export

| Metric | Inputs | Definition (as shown in the app) | Source | Confidence |
|---|---|---|---|---|
| Active days | `user_initiated_interaction_count`, `code_generation_activity_count`, `code_acceptance_activity_count`, `used_agent`, `used_chat`, `used_cli`, `used_copilot_app`, `used_copilot_cloud_agent` (or the older `used_copilot_coding_agent`) | Active days: days with at least one prompt, generation or acceptance, or with agent, chat, CLI, Copilot app or cloud agent use. | Usage export | Measured |
| AI credits | `ai_credits_used` per day | AI credits: the sum of ai_credits_used over the days in the report, rounded to 2 decimals. GitHub counts it for usage analysis, not for invoices. | Usage export | Solid |
| Lines added | `loc_added_sum` per day | Lines added: the sum of loc_added_sum, lines added in the editor with Copilot, agent edits included. Lines are activity, not value: deleting code can be the best work of the week. | Usage export | Measured |
| Missing people | Profiles with no matched usage line | People without a usage line are left out of these numbers; they never count as zero. | Usage export | n/a |

Also per person: days in report (distinct days with a line), interactions, code generations and acceptances (sums over the days), used agent / chat (true on any day). Read in step 4 for the value chain: credits (sum of `ai_credits_used`), lines added (sum of `loc_added_sum`), lines suggested (sum of `loc_suggested_to_add_sum`), agent days (days with `used_agent` or cloud agent), CLI, cloud agent and active code review use (true on any day), and the highest daily `distinct_skill_use_count`, `distinct_mcp_use_count` and `distinct_custom_agent_use_count` (a lower bound for the period). A field the export does not have is left out, never read as 0.

### Investment quadrants

| Metric | Inputs | Definition (as shown in the app) | Source | Confidence |
|---|---|---|---|---|
| Dot | Team, number of people (each once, latest assessment) | One dot is one team. A bigger dot means more people. | Loaded files | Solid |
| Usage, with the usage export | Matched people's active days | Usage (across): share of the team's matched people who used Copilot on at least one day in the report period. It counts whether people use it, not how much. | Usage export | Measured |
| Usage, without it | Credits & usage scores | Usage (across): team average of the self-reported Credits & usage score. Load the usage export to use real activity instead. | Self-reported | Estimated |
| Value | Delivery value and Experience scores | Value (up): each person's average of Delivery value and Experience, then averaged over the team. Self-reported. | Self-reported | Estimated |
| Spread | Same, per person | Grey lines: lowest to highest person in the team. A long line means people work very differently, so look at people, not the average. | Self-reported | Estimated |
| Split | Usage, value | Dashed lines at 60: a fixed split chosen for this tool, not an industry benchmark. | This tool (a fixed setting) | n/a |
| Context first | c1, c2 | Context first: when half or more of a team say last month had little hands-on engineering or was not typical (admin, leave, new role), low usage is not treated as a problem. | Self-reported | Estimated |

Quadrants: Scale (usage and value 60 or more), Coach (high usage, low value), Unblock (low usage, high value), Check in (both low). Context first replaces a low-usage quadrant. A quadrant takes the confidence of its weakest input.

### Fluency

| Metric | Inputs | Definition (as shown in the app) | Source | Confidence |
|---|---|---|---|---|
| Stages and tips | The extension's scoring | Stages and tips are the extension's own scoring from local Copilot session logs, last 30 days, one file per machine. Work outside Copilot, or on a machine with no file, is not included. | Fluency | Measured |
| Several machines | One file per machine | Several files are added together: counts add up, rates are weighted by sessions, and each category shows the highest stage. The files cover the same days, so they can't be split by day. | Fluency | Measured |
| Model behaviour | Models per session, switch rate, distinct models | Model behaviour: model loyalist when one model is used, or fewer than 15% of sessions switch and sessions use under 1.3 models on average; otherwise model explorer when 40% or more of sessions switch or 6 or more models are used; otherwise Mixed. None of these is better; they suit different work. | Fluency | Measured |
| Edits right first time | Edit turns, edit turns with no retry | Edits right first time: edit turns needing no retry or self-correction, divided by all edit turns. | Fluency | Measured |
| What is kept | The file | Kept from the file: stages, evidence lines, tips and counts. Dropped: prompts, file paths, repo names, timings per tool. | Fluency | n/a |
| Team stage counts | People with a file | Counts people per stage as scored by the extension, only for those who attached a file. People without a file are not counted as low. | Fluency | Measured |
| Repos with instructions | Each person's "x of y repos" | Repos with instructions adds up each person's "x of y repos"; the same repo can be counted by two people. | Fluency | Measured |
| Time window | The file | The file covers the last 30 days on one machine. A light month or work on another machine shows up as lower stages; read it next to the work-context panel. | Fluency | n/a |

Merge details: distinct counts (tools, MCP servers, repos) take the highest file, a lower bound; model and skill lists are joined. The same export loaded twice (same time, sessions and stages) is refused.


### Circle

| Metric | Inputs | Formula | Source | Confidence |
|---|---|---|---|---|
| N of M direct reports shared | Reports list, loaded profiles | Reports with a loaded profile ÷ reports on the list | Typed in | Solid |
| Head count per team row | Counted profiles | Count | Self-reported | Solid |

---

## 2. Value chain, Experience lens and ROI (agreed, built in step 4b)

### Inputs the lead types in (Investment page, per team, per month)

The period is **one month**: every input is for one month, and the usage export should cover about one month (GitHub's 28-day report fits). A different length is not converted; the value chain says so when the export covers fewer than 21 or more than 42 days, counted from the earliest to the latest day in the file.

| Input | Unit | Note |
|---|---|---|
| Paid seats | seats | Licences paid for this Circle |
| Licence price | money per seat per month | Prefilled later from public pricing (ADR-0004) |
| AI credits | money per credit, or a money total | With the usage export, credits are counted from `ai_credits_used` and only the price is typed; without it, the month's credit total is typed |
| Training hours | hours in the month | Hours spent in training |
| Practice time | hours in the month | Protected practice hours |
| Hourly cost | money per hour | Turns hours (training, practice, time saved) into money (decision 57). Without it there is no ROI |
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
| Active seats | Logins with 1+ active day: every login in the export when the Circle is one team, else only logins matched to a profile in that team | Usage export | Measured | Usage export |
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

"Training hours vs change in Fluency stage" chart: one dot per team; across = training hours per person in the month (typed per team, decision 58); up = change in stage. Needs two assessments (load the previous team pack too). Unlocked by: the previous team pack, and training hours.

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
| Hours saved per person per week (range) | From d1 bands, low / expected / high: none 0/0/0; under 1 h 0/0.5/1; 1–2 h 1/1.5/2; 2–4 h 2/3/4; 4–8 h 4/6/8; more than 8 h 8/10/12. With "More than 8 hours" a person may type "About how many?" (8 to 40): that is the expected value, low and high are 25% under and over it (decision 59) | Self-reported | Estimated |
| AI PRs pass review | d3 answer distribution | Self-reported | Estimated |
| PR flow | `pull_requests` from the usage export, where repos are on GitHub | Usage export | Measured (**later**: the per-user fields need checking) |

### ROI (ADR-0004)

- People counted: those who shared a profile (no extrapolation to people who did not).
- Value, low / expected / high = Σ hours saved (low / expected / high) × 4.33 weeks per month × hourly cost.
- ROI = (value − C) ÷ C, for each of the three.
- Shown as a range, for example "−20% to +180%, expected +60%", labelled **Estimated** (time saved is self-reported). Never one money figure.
- Always shown next to it, both **Solid**:
  - **Break-even hours**: C ÷ (people × 4.33 × hourly cost) = hours each person must save per week to cover the cost; plus "N of M people say they save at least that".
  - **Idle seat cost** (when the export is loaded).
- Missing input: the panel lists each team without an ROI and what it still needs, and shows no ROI for it. An hourly cost of 0 counts as missing.
- Each value comes from its own group (people matched to the usage export, people with two assessments, people who answered time saved). When that group is under the Circle's floor, the value is hidden with a note, so no one's own numbers show (ADR-0032).
- When team packs are loaded, the most recent costs per team win: costs typed on the page are stamped when typed (clearing a team's costs is stamped too, so an older pack does not fill it again), a pack's by its own stamp or the date the pack was made. Loading last month's pack for history never replaces this month's costs, in any order. The currency on the page wins when set.
- When the people matched to the usage export are under the floor, their credits are hidden and left out of the cost too (the typed credit total is used), so they can't be worked out from the total.

### Experience lens (across all steps)

New questions in the Experience section, **unscored**: they don't change the Experience score, so old and new assessments stay comparable. Each profile records the question bank version (ADR-0016, decision 61).

| Lens | Question | Shown as |
|---|---|---|
| Confidence | "I feel confident using Copilot in my everyday work." | Answer distribution |
| Trust in output | "I trust Copilot's output enough to build on it after a normal review." Plus d3. | Answer distribution |
| Frustration | "Copilot often frustrates me (wrong answers, slow, gets in the way)." Plus the count of people who wrote a "Biggest frustration" comment. | Answer distribution |
| Flow | e2 (existing) | Answer distribution |
| Wellbeing | No stored answer. A private nudge on the developer's own profile when frustration is high or practice time is none. Never on the board (ADR-0003). | Text only |

Each chain chart has an Experience strip beside it (share agree / neutral / disagree for the lens that fits that step) and up to two Voices from the same selection, under the same floors. Counts, not averages.

---


### In the app (step 4b)

The panels beside the value chain charts use these sentences.

| Metric | Definition (as shown in the app) | Source | Confidence |
|---|---|---|---|
| People | People are counted once, with their latest assessment. | Loaded files | Solid |
| Monthly cost | Monthly cost: paid seats times the licence price, plus AI credits times the credit price (or the typed credit total), plus training and practice hours times the hourly cost. | Typed in, usage export | Solid |
| Active seats | Active seats: people in the usage export with at least one active day. With one team, every login in the export counts; with several teams, only logins matched to a profile can be placed in a team. | Usage export | Measured |
| Idle seats and their cost | Idle seats: paid seats minus active seats, never below 0. Idle seat cost: idle seats times the licence price. | Typed in, usage export | Solid |
| Change in Fluency stage | Change in Fluency stage: latest minus previous assessment under the same GitHub handle, on a 1 to 4 scale. It uses the Fluency file's overall stage when both have one, else the average of the six self-rated stages; a file is never compared with a self-rating. | Fluency or self-reported | Measured or Estimated |
| Training vs Fluency chart | Training vs Fluency: one dot per team; across, the team's training hours this month divided by the people who shared; up, the average change in Fluency stage of the people with two assessments. | Typed in, Fluency or self-reported | Weakest input |
| Credits vs output chart | Credits vs output: one dot per team; across, AI credits per matched person; up, lines added per matched person. | Usage export | Measured |
| Credits per 100 lines | Credits per 100 lines: the team's AI credits divided by its lines added, times 100, over people who have both numbers. | Usage export | Measured |
| Hours saved | Hours saved per week, as a range: under 1 hour counts 0 to 1, 1–2 hours 1 to 2, 2–4 hours 2 to 4, 4–8 hours 4 to 8, more than 8 hours 8 to 12, or the person's own number with 25% either side. | Self-reported | Estimated |
| ROI range | ROI range: value minus cost, divided by cost, for the low, expected and high hours saved. Value is hours saved times 4.33 weeks times the hourly cost. Only people who answered count; nobody is extrapolated. | Self-reported, typed in | Estimated |
| Break-even hours | Break-even: the hours each person must save per week to cover the monthly cost, and how many people say they save at least that. | Typed in | Solid |
| ROI confidence | Estimated: time saved is each person's own estimate. Read the ROI next to the solid numbers beside it, never alone. | Self-reported | Estimated |
| Experience lens | Experience lens: answers counted as disagree (1–2), neutral (3) or agree (4–5). Counts, never averages. Teams under the smallest group are left out. | Self-reported | Estimated |

## Out of this document
- Tips selection: see `src/data/tips.ts` and the "How tips are picked" panel (not a computed number).
