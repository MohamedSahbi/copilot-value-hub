# Metric definitions

Every number the app computes is defined here (ADR-0029). The app's "How this is calculated" panels show the sentences in the "Definition" columns word for word: they live in `src/data/definitions.ts`, and a unit test fails when a sentence there is missing here. A metric is not added to the app without a row here.

Part 1 is in the app today (step 4a). Part 2 was agreed on 7 Dec 2026 (decisions 57–62) and is built in step 4b; its in-app wording is added to `src/data/definitions.ts` and this file then. Part 3 lists the 28 KPIs the boards will show (ADR-0036); each board step adds their in-app wording.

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

A separate **low confidence** label marks any team or selection under 5 people (ADR-0032). It never hides anything.

**Rules for every team or department number**
- People counted: `countedRecords` (leaves the lead out when they chose so, ADR-0033).
- "Hide teams with fewer than N people" (ADR-0044): N is 5 by default, and a Circle can lower it to 1, 2 or 3. If someone shared when N was higher, that higher number applies while their answers are loaded (decision 130). N is decided from all loaded profiles, never from the filters. At team level, a role filter needs 2 or more people.
- Teams under N are combined into one "Small teams combined (2 teams, 5 people)" row. If that row is still under N, the next smallest team joins it, so no team can be worked out from the total. Totals count everyone; a whole Circle under N shows only the empty state. Filters pick rows and never split them, and every number on the board comes from the rows shown.
- People without a file are left out of that file's numbers; they never count as zero.

---

## 1. Existing numbers (already in the app)

### Self-assessment scores

| Metric | Inputs | Definition (as shown in the app) | Source | Confidence |
|---|---|---|---|---|
| Answer score | One answer | Every answer becomes 0–100. Agree scales and stars: 1 is 0, 2 is 25, 3 is 50, 4 is 75, 5 is 100; a reversed statement counts 100 minus that. Choice questions have fixed points per option. The tool checklist adds up its points out of 12, capped at 100. | Self-reported | Estimated |
| Perspective score, per person | Their answer scores in that perspective (leader mindset questions only when switched on) | A person's score for a perspective is the average of their answered questions in it. Switched-off perspectives are left out. | Self-reported | Estimated |
| Team or selection score | People's perspective scores; shown only for teams of N or more, or the combined row | A team or selection score is the average of its people's scores. | Self-reported | Estimated |
| Level | A score | Levels: under 40 Needs support, 40–59 Developing, 60–79 Good, 80 and over Great. Fixed lines chosen for this tool, not a benchmark. | Self-reported | Estimated |
| Rounding | Scores | Person scores, team averages and the overall score are rounded to whole numbers; a team average is taken over its people's rounded scores. | Self-reported | Estimated |
| What the scores mean | All scores | Self-reported. It shows how people experience Copilot today, not how well they perform. | Self-reported | Estimated |
| Low confidence label | Team size (counted profiles) | Teams under 5 people are marked low confidence: one person's week moves the average a lot. The label never hides anything. | Loaded files | Solid |
| Since last time | This and the previous assessment under the same handle: this score minus the previous one | "Since last time" compares with your previous assessment under the same GitHub handle. | Self-reported | Estimated |
| Fair comparison | Since last time | The fairest comparison is you against your own next assessment. Colleagues have different work, roles and months. | Self-reported | Estimated |
| Top priorities | Selection scores | The three perspectives with the lowest average in the current selection. | Self-reported | Estimated |
| Below 60 | People's perspective scores | "Below 60" counts people whose own score is under 60, so you see if it is a few people or most of the team. | Self-reported | Estimated |
| Most requested support | "What would help most?" | Most requested support counts the "What would help most?" answers. | Self-reported | Estimated |
| Selection against everyone | Selection and all counted profiles | Average per perspective for the current selection, against everyone loaded in this board. Numbers: selection / everyone. | Self-reported | Estimated |
| Fluency stage counts (board) | Self-rated stages f1–f6 | How many people rate themselves at each stage, per category (pre-filled from their AI Fluency file when attached, then confirmed by them). Counted only, no score. Every stage is a normal place to be. | Self-reported | Estimated |
| Time saved per week (board) | d1 | Each person's own estimate, counted. On this panel it is not turned into hours or money: estimates vary with the kind of work and the week. | Self-reported | Estimated |

The overall score of a person is the average of their perspective scores. Team average on your own profile appears only when the team has max(2, N) or more responses. Work context (c1, c2): low context means hands-on time a quarter or less, or a month that was admin-heavy, away or new; it is context, never a score.

### Usage export

| Metric | Inputs | Definition (as shown in the app) | Source | Confidence |
|---|---|---|---|---|
| Active days | `user_initiated_interaction_count`, `code_generation_activity_count`, `code_acceptance_activity_count`, `used_agent`, `used_chat`, `used_cli`, `used_copilot_app`, `used_copilot_cloud_agent` (or the older `used_copilot_coding_agent`) | Active days: days with at least one prompt, generation or acceptance, or with agent, chat, CLI, Copilot app or cloud agent use. | Usage export | Measured |
| AI credits | `ai_credits_used` per day | AI credits: the sum of ai_credits_used over the days in the report, rounded to 2 decimals. GitHub counts it for usage analysis, not for invoices. | Usage export | Solid |
| Lines added | `loc_added_sum` per day | Lines added: the sum of loc_added_sum, lines added in the editor with Copilot, agent edits included. Lines are activity, not value: deleting code can be the best work of the week. | Usage export | Measured |
| Missing people | Profiles with no matched usage line | People without a usage line are left out of these numbers; they never count as zero. | Usage export | n/a |
| What is not counted | GitHub's usage metrics coverage page (checked 8 Dec 2026, V-03) | Not in the usage export: Copilot Chat on GitHub.com and GitHub Mobile. GitHub's usage metrics count the editors, Copilot CLI and agent apps. | Usage export | n/a |

Also per person: days in report (distinct days with a line), interactions, code generations and acceptances (sums over the days), used agent edits / chat (true on any day; agent edits are `agent_edit` or the cloud agent, ADR-0047). Read in step 4 for the value chain: credits (sum of `ai_credits_used`), lines added (sum of `loc_added_sum`), lines suggested (sum of `loc_suggested_to_add_sum`), agent days (days with agent edits written to files, `agent_edit` in `totals_by_feature`, or the cloud agent; agent mode in chat counts as chat, ADR-0047), CLI, cloud agent and active code review use (true on any day), and the highest daily `distinct_skill_use_count`, `distinct_mcp_use_count` and `distinct_custom_agent_use_count` (a lower bound for the period). A field the export does not have is left out, never read as 0.

### Investment quadrants

| Metric | Inputs | Definition (as shown in the app) | Source | Confidence |
|---|---|---|---|---|
| Dot | Team, number of people (each once, latest assessment) | One dot is one team. A bigger dot means more people. | Loaded files | Solid |
| Usage, with the usage export | Matched people's active days | Usage (across): share of the team's matched people who used Copilot on at least one day in the report period. It counts whether people use it, not how much. | Usage export | Measured |
| Usage, without it | Credits & usage scores | Usage (across): team average of the self-reported Credits & usage score. Load the usage export to use real activity instead. | Self-reported | Estimated |
| Value | Delivery value and Experience scores | Value (up): each person's average of Delivery value and Experience, then averaged over the team. Self-reported. | Self-reported | Estimated |
| Spread | Same, per person | Grey lines: lowest to highest person in the team. A long line means people work very differently, so look at people, not the average. | Self-reported | Estimated |
| Split | Usage, value | Dashed lines at 60: a fixed split chosen for this tool, not an industry benchmark. | This tool (a fixed setting) | n/a |
| Usage source per team | Matched people per team | Each team uses the usage export when at least one of its people is matched to it; otherwise its usage is self-reported. | Usage export or self-reported | n/a |
| No one matched | Matched people per team | No one in these teams is matched to the usage export, so usage is self-reported for every team. Pair usage logins with profiles in Files & data. | Usage export | n/a |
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
| Hourly cost | money per hour | Turns hours (training, practice, time saved) into money (decision 57). Without it there is no ROI. When none is typed, the lead can pick a typical full yearly cost of a developer (60,000, 90,000, 120,000 or 160,000 in the Circle's currency) and the hourly cost is that ÷ 1,600 working hours, rounded; every number that uses it is then labelled Estimated (B3c, decision 213) |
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

Notes shown in the app with the value chain:
- Costs per team are switched off for this Circle (Settings), so paid seats, training hours and return on investment are not shown.
- Needs costs per team, which are switched off for this Circle (Settings).
- Active seats can't be counted for a team with no one matched to the usage export. Pair usage logins with profiles in Files & data.

| Metric | Formula | Source | Confidence | Unlocked by |
|---|---|---|---|---|
| Active seats | Logins with 1+ active day: every login in the export when the Circle is one team, else only logins matched to a profile in that team | Usage export | Measured | Usage export |
| Idle seats | max(0, paid seats − active seats) | Typed + export | Solid | Usage export and paid seats |
| Idle seat cost | Idle seats × licence price | Typed + export | Solid | Same |
| Features used | Share of people per feature: export flags (`used_chat`, `used_cli`, `used_copilot_app`, `used_copilot_cloud_agent`, `used_copilot_code_review_active`) and agent edits (`agent_edit` in `totals_by_feature`; `used_agent` is agent mode in chat, counted as chat, ADR-0047) when loaded, else the a1 checklist | Export or self-reported | Measured or Estimated | Works with the assessment alone |

"Paid vs active seats" chart: one bar for paid, one for active, the gap labelled idle with its cost. If active > paid, say the export holds people outside this Circle's seats.

### Depth (step 3)

| Metric | Formula | Source | Confidence |
|---|---|---|---|
| Fluency stage per person | Fluency overall stage when attached; else the mean of the six self-rated stages (Skeptic 1 … Strategist 4) | Fluency or self-reported | Measured or Estimated |
| Change in Fluency stage | Latest − previous stage per person with 2 assessments under the same handle; team = mean of those people | Same | Same |
| Agent days share | Days with agent edits written to files (`agent_edit`) or the cloud agent ÷ active days. Agent mode in chat (`used_agent`) is chat (ADR-0047) | Usage export | Measured |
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
- Each value comes from its own set of people (people matched to the usage export, people with two assessments, people who answered time saved). When those people are fewer than N, the value is hidden with a note, so no one's own numbers show (ADR-0032).
- When team packs are loaded, the most recent costs per team win: costs typed on the page are stamped when typed (clearing a team's costs is stamped too, so an older pack does not fill it again), a pack's by its own stamp or the date the pack was made. Loading last month's pack for history never replaces this month's costs, in any order. The currency on the page wins when set.
- When fewer than N people are matched to the usage export, their credits are hidden and left out of the cost too (the typed credit total is used), so they can't be worked out from the total.

### Experience lens (across all steps)

New questions in the Experience section, **unscored**: they don't change the Experience score, so old and new assessments stay comparable. Each profile records the question bank version (ADR-0016, decision 61).

| Lens | Question | Shown as |
|---|---|---|
| Confidence | "I feel confident using Copilot in my everyday work." | Answer distribution |
| Trust in output | "I trust Copilot's output enough to build on it after a normal review." Plus d3. | Answer distribution |
| Frustration | "Copilot often frustrates me (wrong answers, slow, gets in the way)." Plus the count of people who wrote a "Biggest frustration" comment. | Answer distribution |
| Flow | e2 (existing) | Answer distribution |
| Wellbeing | No stored answer. A private nudge on the developer's own profile when frustration is high or practice time is none. Never on the board (ADR-0003). | Text only |

Each chain chart has an Experience strip beside it (share agree / neutral / disagree for the lens that fits that step) and up to two Voices from the same selection, under the same N. Counts, not averages.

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
| Experience lens | Experience lens: answers counted as disagree (1–2), neutral (3) or agree (4–5). Counts, never averages. Teams with fewer than the number of people set in Settings are left out. | Self-reported | Estimated |

## 3. The 28 KPIs for the boards (agreed 8 Dec 2026, ADR-0036)

These are the only KPIs the boards (ADR-0037) may show. They are not in the app yet: each board step adds its rows to `src/data/definitions.ts` in this wording. Parts 1 and 2 stay as they are until their screens are retired (step B5). The build rules (privacy functions, adapters, phase classification, acceptance tests) are in `docs/specs/boards-and-kpis.md`. Talks S1 to S4 are GitHub Universe 2026 sessions, described without company names (ADR-0025).

### How to read every KPI

Every KPI shows its number, how sure it is, the days it covers and its **quality pair** together: the number to read beside it, so that more of one thing can't hide less of another (more pull requests next to how long their review takes). It shows first as a change against the same team's or project's own starting point (its **baseline**).

- **Solid**: straight from a system export or billing record (a count, sum or median the source provides).
- **Measured**: computed from system data, but relying on an aggregation or attribution choice.
- **Estimated**: self-reported, typed in, forecast or modelled. A derived value takes the weakest label of its inputs.
- **Surface**: one place where someone uses AI, such as completions, chat, agent edits in the editor, Copilot CLI, the cloud agent or code review.
- **Active**: used any surface on at least one day in the window. **Engaged**: phase 1 or higher, using a surface on 2 or more days in 28 (GitHub's rule).
- **Phases**: 0 Not engaged, 1 Assist, 2 Pair, 3 Delegate, 4 Orchestrate: how much work a person hands to AI, not skill. One universal scale for every tool (ADR-0043); a tool maker's own phases, such as GitHub's (Code-first, Agent-first, Multi-agent; the `ai_adoption_phase` field in its export), are translated to this scale and shown beside it. Phases are ordered categories: never averaged; a person's overall phase is their reach, a team's single number the median.
- **Min people**: the Circle's minimum team size hides a team's own value (ADR-0044: 5 by default, a Circle can lower it; small teams are combined into one row); when a Circle lowers it, a value below the KPI's min people carries the **low confidence** label instead (ADR-0032). A minimum in merged PRs is different: a ratio over fewer PRs says "Not enough data", because too few events say little.
- **No data is never zero**. A missing field gives "no data" and names the file that fills it.
- **Baseline**: the starting point, set the first time a team's or project's files are loaded. Changes compare a team with its own baseline, or with a **matched cohort** (a group of similar people, such as the same phase, followed over the same weeks); teams are never ranked against each other. Charts across teams sort by name, never by value.
- **Evidence grades** (from the Evidence base): A randomised trial, B large telemetry study, C large survey, D case study or practitioner talk. S1 to S4 in the Evidence column are four talks from GitHub Universe 2026, a yearly GitHub conference.
- **Sources of data**: U Copilot usage export, F Fluency export, B billing report, S self-assessment or survey, M imported or typed (delivery system, value stories).

### Investment (shown only with the cost view on)

These six answer what is being spent; they never headline a board and never show per person.

| ID | KPI and question | Formula | Window · min people | Label | Paired with | Evidence (grade) |
|---|---|---|---|---|---|---|
| INV-01 | Total AI cost: what are we really spending? | Sum of cost amount by tool and cost centre (seats + AI credits + platform) | Calendar month · none | Solid from billing, else Estimated | INV-02; break-even hours | Gartner C-suite survey: 11% did not know their AI spend; Gartner (Dec 2026): licence cost, utilisation, token use and output quality drive cost (C) |
| INV-02 | Cost per active developer: what does one active user cost? | INV-01 ÷ active people in the month | Calendar month · 5 people | Measured | ADO-01 | Gartner (Dec 2026) recommends cost per developer (C) |
| INV-03 | Cost per merged PR: what does one unit of output cost? | INV-01 for the tool ÷ Σ prs_merged in the scope's repos. Caption: "includes all PRs, not only AI-assisted ones" | Calendar month · 20 merged PRs | Measured | OUT-04, OC-03 | Atlassian AI SDLC Index (DX data): AI spend per unit of output rose from $8.85 to $39.98, Apr–Sep 2026 (B/C) |
| INV-04 | Idle and overlapping seats: where do seats go unused? | Seats with 0 active days in 28; people holding seats in 2 or more AI tools | 28 days · counts only | Solid | ADO-01 | Cui et al.: only 44–62% took up access in the first months (A); Gartner: licence utilisation is a cost driver (C) |
| INV-05 | AI credit consumption: how are credits spread? | Total, median and p90 of credits_used per engaged person (p90 hidden under 5 people, even when a Circle lowers the minimum) | 28 days · 5 people | Solid | DEP-01 | S1: half the top credit users were not innovators, so consumption is never a skill measure (D) |
| INV-06 | Spend forecast: what will next quarter cost? | Linear trend of the last 3 months of INV-01, band ± the largest monthly residual; token-cap hits and overage fees if the billing export has them | Next quarter · none | Estimated | INV-01 | Gartner (Dec 2026): 80% of enterprises predicted to face budget overruns from consumption-priced coding tools by 2027 (C); S2: CIO questions are about projecting spend (D) |

### Adoption

Adoption shows where people are on the journey; it is a diagnostic, never a target.

| ID | KPI and question | Formula | Window · min people | Label | Paired with | Evidence (grade) |
|---|---|---|---|---|---|---|
| ADO-01 | Adoption funnel: where do people drop off? | Counts and % of seats: seats → active → engaged (phase ≥ 1) → delegating (phase ≥ 3). The first step reads "people with access who haven't started yet" | 28 days · 5 people | Solid | EXP-01 | Cui et al.: 44–62% uptake in the first months (A); S3: doubling seats left usage lagging until training and community; S4: 17% of licensed users didn't know how to start (D) |
| ADO-02 | Active days per person: how regular is use? | Median and distribution of distinct active days | 28 days · 5 people | Solid | DEP-01 | DX Q4 2025: daily users merge a median 2.3 PRs a week vs 1.4 for non-users (B/C); GitHub's 2-days-in-28 engagement rule |
| ADO-03 | Stale use: whose way of working has stopped moving? Shown as "ready for a next step" | % of engaged people whose phase hasn't risen in 90 days and who used no new surface in 60 days | 90 days · 5 people (team view); a person sees only their own nudge | Measured | DEP-01 | S1: opinions move linearly while tools improve exponentially; S3: users stuck on completions don't know models improved (D); DX efficiency plateau: two-thirds of peak savers reported less later (B/C) |

### Depth

Depth shows how much work people hand to AI; it predicts output better than activity does.

| ID | KPI and question | Formula | Window · min people | Label | Paired with | Evidence (grade) |
|---|---|---|---|---|---|---|
| DEP-01 | Phase distribution: how agentic is our work? | % of seat holders in each phase 0–4, per tool, per month, side by side; plus a combined distribution by each person's reach (highest phase in any tool, each person counted once). A single number is the median phase, labelled as such, never a mean. Headline = movement between phases since baseline. Vendor labels ("GitHub phases, May 2026") shown as a versioned translation | 28 days, monthly trend · 5 people | Solid | OUT-01 | NBER w35275: commits +30% autocomplete, +180% sync agents, +240% async agents (B); S3, GitHub's metrics team: about 70% of developers in phases 0–1, throughput rising by phase (D); Parasuraman, Sheridan and Wickens (2000): automation as a continuum of levels, the basis of the five phases |
| DEP-02 | Surface breadth: how many ways do people use AI? | Median number of engaged surfaces per engaged person | 28 days · 5 people | Solid | DEP-01 | GitHub adoption phases: phase 3 = two or more agent surfaces; NBER: each added tool generation raises output (B) |
| DEP-03 | Context practices: are we giving the models our context? | % of repos with AI instruction files, prompt files or MCP configuration | Quarter · none | Measured (repo scan) or Estimated (self-report) | OC-03 | Apollo.io: gains appeared where context files existed (B); Gartner: governed context predicted to raise agent accuracy, a prediction (C) |

### Output

Output counts what got merged; every number here sits next to its quality pair, because more PRs can simply mean bigger, slower reviews.

| ID | KPI and question | Formula | Window · min people | Label | Paired with | Evidence (grade) |
|---|---|---|---|---|---|---|
| OUT-01 | Merged PRs per active developer: is throughput rising? | Σ prs_merged ÷ active people ÷ weeks, for the scope's repos; on `/value` from the delivery file, whatever hosts the code (decision 203). By phase cohort (org level): total_pull_requests_merged[p] ÷ users_in_phase_28d[p] from `totals_by_ai_adoption_phase`; a correlation, since deeper users choose themselves | 4-week rolling · 5 people | Measured | OUT-04, OC-03 | Cui et al.: +26% completed tasks (A); Okta: +37% PRs per engineer after the agent rollout (B); DX: 2.3 vs 1.4 PRs a week (B/C) |
| OUT-02 | Agent-authored PR share: is the agent producing work we keep? | prs_merged_ai_authored ÷ prs_merged | 28 days · 20 merged PRs | Solid | OC-03 | METR maintainer review: about half of test-passing AI PRs would not be merged (B); Gartner (Dec 2026): agent PRs merged as a quality metric (C) |
| OUT-03 | Time to first review: is review becoming the bottleneck? | Median and p90 of min_ready_to_first_review, in hours. Caption: "median of daily medians" (GitHub's repository report) or "median of weekly medians" (the delivery file) | 28 days · 20 merged PRs | Measured | OUT-01 | Faros AI: +91% review time on high-AI teams (B); Atlassian AI SDLC Index: 31 min to first review at 20–40% AI-written code vs 98 min at 80%+ (B/C) |
| OUT-04 | PR size: are PRs getting too big to review? | pr_size_median and pr_size_p90 (lines changed) | 4 weeks · team | Solid | OUT-01 | Faros AI: +154% PR size (B); S1: chasing merged PRs produced huge PRs (D) |
| OUT-05 | Review load: is the work moving to seniors? | reviews_per_reviewer per week | 4 weeks · team | Solid | OUT-03 | Atlassian AI SDLC Index: PR reviews per person per month rose from 12.8 to 22.3 in 2026 (B/C); S2: weak fundamentals flood review (D) |

### Outcome

Outcome is where the value claim lives; it needs delivery data (a collector script or CSV kit), so most companies fill it after the first month.

| ID | KPI and question | Formula | Window · min people | Label | Paired with | Evidence (grade) |
|---|---|---|---|---|---|---|
| OC-01 | Lead time: do we ship faster? | lead_time_hours_median, commit (or idea) to production | 4 weeks · team | Solid | OC-02 | GitHub ESSP and DX Core 4 use it; NBER: commits +240% became releases +30% (B); S2: time to production paired with bugs and outages (D) |
| OC-02 | Change failure rate: is quality holding? | change_failure_rate: failed deployments ÷ deployments | 4 weeks · team | Solid | OC-01 | DORA 2024: −7.2% stability per 25% more AI adoption; DORA 2025: instability remains (C); Faros AI: +9% bugs per developer (B) |
| OC-03 | Rework rate: are we producing slop? | Share of changed lines edited again or reverted within 21 days, as the collector script defines it | 4 weeks · team | Measured | OUT-01 | NBER: developers delete 12.2× more lines with sync agents (B); Apollo.io: revert rate (B); S2: 47% of one team's time went to fixing AI-generated slop (D) |
| OC-04 | Time to fix: do we fix incidents and vulnerabilities faster? | vuln_fix_days_median and incident count | 4 weeks · team | Solid | OC-02 | Liu et al. (SMU): over 15% of AI-assistant commits introduce an issue (B); S3: incident-to-resolution cycle time; S4: vulnerability remediation mattered most to leaders (D) |
| OC-05 | Capacity for new work: are we clearing work we never got to? | Completed items tagged as new capability ÷ all completed items (maintenance, bugs, toil) | 4 weeks · team | Measured | OC-03 | Atlassian State of DevEx 2026: more capacity for new work is a named outcome (C); S2: legacy modernisation, about 13 weeks of work (D) |
| OC-06 | Value stories: what business value can we point to? | Count and summed value range by value_type, from structured stories (problem, AI cost, time saved, value unblocked, confidence, the KPI or P&L line it moves) | Quarter · none | Estimated unless evidence links measured data | INV-01 | BCG Applied AI Index 2026: 95% of future-built firms measure via P&L or proxy KPIs (C); S3: "thousands to unblock millions"; S4: a story leaders can repeat wins funding (D) |

### Experience

Experience is how people feel and learn; all of it is self-reported, so it is labelled Estimated and always sits beside measured data.

| ID | KPI and question | Formula | Window · min people | Label | Paired with | Evidence (grade) |
|---|---|---|---|---|---|---|
| EXP-01 | Time saved: does it help people? | Median band of self-reported weekly hours saved | Quarter · 5 respondents | Estimated | OUT-01 | METR RCT: 19% slower while believing 20% faster, the reason it is never ROI on its own (A); DX: about 3.6 h a week (B/C); S3: 5.8 h a week (D) |
| EXP-02 | Safe to experiment: can people learn here? | % answering 4 or 5 on a 1–5 scale to "I feel safe to experiment and fail with AI in my team" | Quarter · 5 respondents | Estimated | ADO-03 | S2: metrics used as a stick kill experimentation; S4: trust and "show what failed" drove adoption (D); Atlassian 2026: a clear AI strategy goes with less friction (C) |
| EXP-03 | AI management time: is AI creating a hidden tax? | % spending 4+ hours a week reviewing, correcting or managing AI output | Quarter · 5 respondents | Estimated | EXP-01 | Atlassian State of DevEx 2026: 49% spend 4+ hours a week managing AI tools; 65% correct AI work that missed the intent (C) |
| EXP-04 | Protected learning time: is leadership giving people slack? | Median hours a week | Quarter · 5 respondents | Estimated | DEP-01 | Anthropic RCT: 17% lower mastery when AI replaced understanding (A); S2: one firm took about a year to reach 95% AI-written code, and expecting normal speed meanwhile was a mistake (D) |
| EXP-05 | Reuse and community: is adoption sustaining itself? | Shared skills or instruction files reused by 2+ teams; active champions; demos held | Quarter · none | Measured | ADO-01 | S4: 100+ contributors to a shared prompt library, "questioners became answerers" (D); Gartner value-risk flywheel: reuse is good momentum (C) |

EXP-01 to EXP-04 are the only KPIs that need a person's own answer. `/me` asks them in "More questions" (question bank 3, ADR-0057): time saved (`d1`, `d1x`), "I feel safe to experiment and fail with AI in my team." on a 1 to 5 agree scale (`exp2`), hours a week reviewing, correcting or managing AI output (`exp3`, the same bands as time saved; EXP-03 counts 4–8 hours and more), and hours a week set aside to learn and practise AI tools (`exp4`: none, under 1, 1–2, 2–4, more than 4). Four questions of context follow, not KPIs: typical month (`c2`), and optional what would help most (`needs`), biggest win (`win`) and biggest frustration (`pain`).

### Break-even and ROI range

ROI is shown in two steps, break-even first, and only on the VP board with the cost view on. Both are already built (Part 2); ADR-0036 settles the two details that differed from the KPI review.

**Break-even hours**: the hours each person must save per week to cover the month's cost C.

```
break-even = C ÷ (n × 4.33 × c)
```

C = total monthly cost, n = people counted, c = hourly cost, 4.33 = weeks per month. Shown with "N of M people say they save at least that", EXP-01's band, and the dated DX benchmark of about 3.6 to 4.7 hours a week (Estimated).

**ROI range**: low, expected and high, from EXP-01's bands.

```
ROI = (h × c × n × w × r − C) ÷ C
```

h = hours saved per person per week, w = weeks in the period, r = share of saved time that becomes delivered work. Value stories (OC-06) sit beside the range, never added to it.

In plain words: no return shows until the reader types the share of saved time that becomes delivered work. It has no default, because saved time isn't delivered work on its own (decisions 119 and 201). Until then the board shows break-even hours only.

| Detail | Built today (Part 2) | KPI review | Proposed (ADR-0036, decision 119) |
|---|---|---|---|
| Realisation share r | Not in the formula (r = 1 in effect) | Required, no default; the user sets and owns it | Add r with no default; no ROI until it is set. Gartner's "time saved isn't value realised" and METR's perception gap support it. _(Decided 10 Dec, decision 201: typed on `/value`, B3a)_ |
| Break-even label | Solid (typed inputs count as Solid, ADR-0004) | Estimated (hourly cost typed by hand) | Keep the repo's rule: typed costs are Solid by ADR-0004 |

### References

All sources below were read for the review doc between 5 and 8 December 2026; Gartner documents behind a paywall were checked from their public summaries only. Grades as in How to read every KPI.

| Source | Publisher, date | Type | Grade |
|---|---|---|---|
| [The Effects of Generative AI on High-Skilled Work: three field experiments](https://pubsonline.informs.org/doi/fpi/10.1287/mnsc.2025.00535) | Cui, Demirer, Jaffe, Musolff, Peng, Salz, Management Science, 2025 | RCT | A |
| [How much does AI impact development speed?](https://arxiv.org/abs/2410.12944) | Paradis et al., Google, ICSE 2025 | RCT | A |
| [Measuring the Impact of Early-2025 AI on Experienced Open-Source Developer Productivity](https://arxiv.org/abs/2507.09089) | METR, Jul 2025 | RCT | A |
| [How AI assistance impacts the formation of coding skills](https://www.anthropic.com/research/AI-assistance-coding-skills) | Shen and Tamkin, Anthropic, Jan 2026 | RCT | A |
| [The Impact of AI Tool on Engineering at ANZ Bank](https://arxiv.org/abs/2402.05636v2) | Chatterjee et al., ANZ, Apr 2024 | Controlled experiment | A− |
| [Writing Code vs. Shipping Code (NBER w35275)](https://nber.org/papers/w35275) | Demirer, Musolff, Yang, May 2026, rev. Sep 2026 | Matched event study | B |
| [Many SWE-bench-passing PRs would not be merged into main](https://metr.org/notes/2026-03-10-many-swe-bench-passing-prs-would-not-be-merged-into-main/) | METR, Mar 2026 | Blinded maintainer review | B |
| [Debt Behind the AI Boom](https://arxiv.org/abs/2603.28592) | Liu et al., Singapore Management University, 2026 | Repository mining | B |
| [Does AI Actually Boost Developer Productivity?](https://www.ai.engineer/talks/tbDDYKRFjhk-ai-developer-productivity) | Denisov-Blanch, Stanford, 2025 | Git-history study (talk) | B |
| [AI engineering productivity study](https://www.okta.com/blog/industry-insights/ai-engineering-productivity-okta-study/) | Okta, 2026 | Own before/after study | B |
| [How we measured AI tooling productivity across 250+ engineers](https://www.apollo.io/tech-blog/how-we-measured-ai-tooling-productivity-gain-across-250-engineers-at-apolloio) | Apollo.io, Jan 2026 | Own telemetry and surveys | B |
| [AI Productivity Paradox Report](https://www.faros.ai/blog/ai-software-engineering) | Faros AI, 2025 | Vendor telemetry | B |
| [AI SDLC Index](https://www.atlassian.com/blog/ai-sdlc-index) | Atlassian with DX data, 2026 | Vendor telemetry and survey | B/C |
| [AI-assisted engineering: Q4 impact report](https://getdx.com/blog/ai-assisted-engineering-q4-impact-report-2025/) | DX, 2025 | Vendor telemetry and survey | B/C |
| [The AI efficiency plateau](https://newsletter.getdx.com/p/the-ai-efficiency-plateau) | DX, May 2026 | Vendor survey panel | B/C |
| [AI Copilot Code Quality research](https://www.gitclear.com/ai_assistant_code_quality_2025_research) | GitClear, 2025 | Vendor code analysis | B |
| [The State of Developer Experience in 2026](https://www.atlassian.com/teams/software-development/state-of-developer-experience-2026) | Atlassian, 2026 | Survey | C |
| [2024 DORA Report announcement](https://cloud.google.com/blog/products/devops-sre/announcing-the-2024-dora-report) | Google DORA, Oct 2024 | Survey | C |
| [2025 DORA report findings](https://blog.google/technology/developers/dora-report-2025/) | Google DORA, Sep 2025 | Survey | C |
| [DORA AI Capabilities Model](https://cloud.google.com/blog/products/ai-machine-learning/introducing-doras-inaugural-ai-capabilities-model) | Google DORA, Sep 2025 | Framework from survey | C |
| [Only 13% of CIOs report significant AI value](https://www.gartner.com/en/newsroom/press-releases/2026-10-19-gartner-survey-finds-only-13-percent-of-cios-say-their-enterprise-has-realized-significant-or-transformational-value-from-ai) | Gartner, Oct 2026 | Survey (press release) | C |
| [Only 22% have scaled AI across business units](https://www.gartner.com/en/newsroom/press-releases/gartner-survey-finds-only-22-percent-of-organizations-have-successfully-scaled-ai-across-multiple-business-units) | Gartner, Sep 2026 | Survey (press release) | C |
| [Regular AI assessments triple the likelihood of high value](https://www.gartner.com/en/newsroom/press-releases/2025-11-04-gartner-survey-finds-regular-ai-system-assessments-triple-the-likelihood-of-high-genai-value) | Gartner, Nov 2025 | Survey (press release) | C |
| [How to Maximize ROI From AI Investments in Software Engineering](https://www.gartner.com/en/documents/7756821) | Gartner, Apr 2026 | Research (summary only) | C |
| [Prove AI ROI in Your SDLC With Value Stream Mapping](https://www.gartner.com/en/documents/8564673) | Gartner, Oct 2026 | Research (summary only) | C |
| The Hidden Costs Undermining AI Coding ROI; AI Success Depends on Managing Risk; AI Context Platforms Help Close the Agentic AI Value Gap | Gartner, Oct–Dec 2026 | Public articles (saved copies supplied by the author) | C |
| [The Widening AI Value Gap](https://www.bcg.com/publications/2025/are-you-generating-value-from-ai-the-widening-gap) | BCG, Sep 2025 | Survey | C |
| [The Formula for Agentic AI Value (Applied AI Index 2026)](https://www.bcg.com/publications/2026/the-formula-for-agentic-ai-value) | BCG, 2026 | Survey | C |
| [The State of AI in 2025](https://www.mckinsey.com/capabilities/tech-and-ai/our-insights/the-state-of-ai-2025) and [2026](https://www.mckinsey.com/capabilities/quantumblack/our-insights/the-state-of-ai) | McKinsey | Survey | C |
| [AI Adoption Maturity Model (preliminary)](https://www.sei.cmu.edu/documents/6413/AI-Maturity-Model-Overview.pdf) | SEI, Carnegie Mellon, with Accenture, Dec 2025 | Framework | n/a |
| [AI Measurement Framework](https://getdx.com/ai-measurement-framework/) | DX | Framework | n/a |
| [Engineering System Success Playbook metrics](https://wellarchitected.github.com/library/productivity/recommendations/engineering-system-metrics) | GitHub, 2025 | Framework | n/a |
| [Copilot AI adoption phases](https://docs.github.com/en/copilot/reference/copilot-usage-metrics/ai-adoption-phases) and [usage metrics API fields](https://docs.github.com/en/copilot/reference/copilot-usage-metrics/metrics-api-fields) | GitHub Docs, 2026 | Product documentation | n/a |
| [Measuring the impact of GitHub Copilot](https://resources.github.com/learn/pathways/copilot/essentials/measuring-the-impact-of-github-copilot) | GitHub | Guidance | n/a |
| GitHub Universe 2026 sessions S1–S4 (transcripts supplied by the author) | S1 an AI fluency talk by a bank; S2 a partner panel at GitHub HQ; S3 a measurement session with two enterprises and GitHub's metrics team; S4 a community-led adoption talk. Oct 2026 | Practitioner talks | D |

Added from the universal phase model doc (8 Dec 2026), with how much was read:

| Source | Publisher, date | Type | Grade |
|---|---|---|---|
| [A model for types and levels of human interaction with automation](https://doi.org/10.1109/3468.844354) | Parasuraman, Sheridan, Wickens, IEEE Trans. SMC Part A 30(3), 2000; abstract read | Theory paper | n/a |
| [Frontier Firm playbook](https://adoption.microsoft.com/files/copilot/FrontierFirmPlaybook.pdf) | Microsoft; summary read | Organisation-level framework | n/a |
| [Claude Code analytics](https://code.claude.com/docs/en/analytics) and [usage analytics](https://support.claude.com/en/articles/12157520-claude-code-usage-analytics) | Anthropic; from search results | Product documentation | n/a |
| [Cursor usage analytics](https://cursor.com/docs/account/teams/analytics) and [Analytics API](https://cursor.com/docs/account/teams/analytics-api) | Cursor; from search results | Product documentation | n/a |
| Five levels of AI-assisted programming | Dan Shapiro; practitioner blog, cross-reference only | Practitioner model | D |

---

## Out of this document
- Tips selection: see `src/data/tips.ts` and the "How tips are picked" panel (not a computed number).
