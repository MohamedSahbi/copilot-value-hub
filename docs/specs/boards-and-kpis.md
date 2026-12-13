# Boards and KPIs: design spec

- **Status:** Proposed (step D0, 8 Dec 2026)
- **Decisions:** ADR-0035 to ADR-0043, decision log items 101–124
- **KPIs:** `docs/metric-definitions.md` Part 3 (the formulas live there, not here)
- **Plan:** steps D0 to B5 in `docs/planning/plan.md`

The portal opens on one question ("What do you want to know?"; _(8 Dec: the heading reads "Start with your question", decision 139)_), routes to one of four boards built only from the 28 evidence-backed KPIs, and leads with added value and progress against each team's or project's own baseline. Cost stays hidden by default. This spec moves the 8 Dec 2026 handover and the KPI review's build spec into the repo; where they differ, the ADRs win. Sections 1 to 4 and 7 to 10 keep the build spec's numbers for traceability (5 and 6 are in `metric-definitions.md` Part 3). Changes made on 8 Dec are marked _(8 Dec: …)_. Talks S1 to S4 are GitHub Universe 2026 sessions, described without company names (ADR-0025).

## Boards: what each audience sees first

Each board opens on its reader's question and shows five or six headline tiles, all from the 28 KPIs; the other KPIs sit one click down under "Go deeper". Value and progress lead; cost appears only on the VP board, as one context line, and only when the cost view is on (ADR-0040).

| Board and route | Opens on | Headline tiles (KPI IDs) | Cost |
|---|---|---|---|
| VP, `/value` | Is AI adding value for what we invest, and what should we improve? | A "Since the start" strip of changes in plain words, then: OUT-01 merged PRs per person a week from the delivery file, with OUT-04 (decision 203; GitHub's split by its own phases later, as an extra line) · OC-01 lead time paired with OC-02 change failure rate, against baseline · DEP-01 phase movement for every team · EXP-01 time saved (Estimated) · OC-06 value stories _(10 Dec, B3a: layout D, decision 204)_ | With the cost view on: INV-01 and INV-03 next to break-even hours and the return, which needs the share of saved time (decision 201) |
| Team lead, `/team` | How is our adoption journey going, and what is the next step? | DEP-01 phase movement · ADO-01 funnel · ADO-03 stale use, worded as "ready for a next step" · OUT-03 time to first review with OUT-04 PR size · EXP-05 reuse and community · a playbook card on every red signal | None |
| Developer, `/me` | Where am I, and what do I try next? | Two-axis quadrant from the quick pass · own phase · change since last time · one or two tips. Private by default | Own credits, privately, if they load their own file |
| Project, `/project` | How is AI helping this project deliver on time and on quality? | OUT-01 and OC-01 against the project's own baseline · OUT-02 agent-authored PR share · OC-02 change failure rate and OC-03 rework rate · DEP-01 for the roster | None; budgets stay in GitHub billing |

How tiles read:
- The headline is the change since the scope's baseline ("lead time down 12% since baseline"); the level sits underneath ("3.1 days").
- Every speed tile carries its quality pair in the same card (OUT-01 with OUT-04, OC-01 with OC-02).
- A tile with no data says which file or source unlocks it; it never shows 0.
- Every tile carries its confidence label and a "How this is calculated" link to the Reference page.
- On day one most companies only have the Copilot exports, so INV, ADO and DEP tiles fill first; OC tiles fill when delivery data arrives.

**First visit.** The landing page from step A1 is replaced by the one question. Each answer opens a board on its own route; the old tab page stays at `/explore` until the last board ships, then only Files and data and Settings remain outside the boards. The answer only sets the intent: what a board can show still follows ADR-0002. A board with too little data shows sample data or names the file that fills it.

## Scope: teams, projects and departments

One entity carries every grouping (ADR-0039), so the same board code serves a team, a project or a department.

```
Scope { id, kind: team | project | department, members: PersonSelector, repos: RepoSelector, parent?: Scope.id, baseline?: { window, values } }
KPI(scope, window) -> { value, change_vs_baseline, label: Solid | Measured | Estimated, reason, group_size }
```

- **Team**: today's Circle; members from profiles and the reports list (ADR-0033); repos optional.
- **Project**: a set of repos plus a roster typed by the project lead. The roster is required, because the Copilot exports do not say who worked in which repo.
- **Department**: a parent of teams (ADR-0013).

**Credits for a project** come from people: GitHub attributes AI credits to the user who triggered them, or to the organisation that granted the licence, and the billing report has no repository column. For a project P over the elapsed period:

```
credits_low      = Σ credits of roster members on no other project's roster
credits_high     = Σ credits of all roster members
credits_expected = Σ (member's credits ÷ number of projects the member is on)
```

- Label: Estimated. Solid when the project maps one-to-one to a GitHub cost center, because cost centers are charged by the users in them.
- The board says "credits of people working here", never "spent in this project".
- Equal splitting across projects is a modelling choice, not a research finding; the "How this is calculated" panel says so.
- Exact per-repo credits exist only in each developer's local Copilot telemetry. That stays a possible opt-in later (Measured, with a coverage percentage).

**Minimum team size**: every project or team number follows ADR-0044 ("Hide teams with fewer than N people", 5 by default; small teams are combined into one row). Many small projects will fall under it, so each board has an empty state that says how many people it needs.

## Cost view: hidden by default

The six INV KPIs stay hidden until a Circle turns the cost view on (ADR-0040): the existing "Costs per team" switch, with its default changed to off (done in B3a, 10 Dec).

| Rule when the cost view is on | Why | Reuses |
|---|---|---|
| Cost only for teams at or above the minimum team size. Never per person, never a list of heavy users; INV-05's p90 is hidden under 5 people, and a cost tile for one person is hidden, even when a Circle lowers the minimum to 1 | Credits are never a measure of skill | ADR-0044 |
| Every cost tile sits beside its value pair: INV-03 beside OUT-01, INV-01 beside break-even hours and OC-06 | The pairing rule | Value chain panels |
| Turning the view on is a Circle setting, and members are told ("Your lead can see cost for this team") | Visibility chosen openly | ADR-0015, ADR-0010 |
| Every cost chart shows its formula and confidence label | The point of showing cost at all | ADR-0029 |
| A developer can always see their own credits by model, privately | Seeing one's own cost improves model choices (S3) | ADR-0019 |

Costs are typed per team on `/value`, in a form under the cost card whose title follows the team picker ("Costs for <team>, this month", or "Costs per team, this month" for all teams). The form shows each team's inputs and whether it counts yet, in words, never a cost total per team. `/team` links to it with its team picked when the cost view is on, and the lead's team pack carries the costs (B5b, decision 224).

INV-04 idle seats is worded on the boards as the first step of the ADO-01 funnel ("people with access who haven't started yet"), so the adoption fact shows without the cost view.

## 1. Rules for implementing agents

**Read in this order before writing code:** `PRODUCT.md`, `AGENTS.md` and `CLAUDE.md`, the ADRs in `docs/adr/`, then ADR-0035 to ADR-0043 and `docs/metric-definitions.md` Part 3, then the sections below for the step you are working on.

**MUST**

1. Implement every KPI exactly as its row in `docs/metric-definitions.md` Part 3 defines it: same formula, inputs, window, minimum people and pairing.
2. Give every displayed number a confidence label (Solid, Measured or Estimated) using the rules in `docs/metric-definitions.md` Part 3.
3. Show each KPI that has a "paired with" entry next to its pair, in the same card or row.
4. Enforce the privacy rules in section 8 in code, with unit tests, not only in the UI.
5. Write the acceptance tests in section 9 for the KPIs you touch, using fixtures in `test-data/`.
6. Read export fields defensively: a missing field gives a "no data" state, never a crash or a zero.
7. Write an ADR (using the repo's `decision-check` skill) for any deviation from this spec.

**MUST NOT**

1. Rank, score or sort named individuals in any team or department view.
2. Show lines of code, acceptance rate or AI credits as a headline or as a measure of skill. _(8 Dec: cost KPIs show only with the cost view on, ADR-0040.)_
3. Show ROI as a single number.
4. Send any data off the device. The only network call allowed is the existing analytics on the public build. _(8 Dec: applies to the public build; the self-hosted rule is decided when that edition is unparked, ADR-0042.)_
5. Invent export field names. If a field in section 3 is marked VERIFY and you can't confirm it from the official docs or a real sample, stop and ask.
6. Treat "no data" as zero in any calculation.

**Stop and ask when:** a formula needs a field that isn't in section 3; a test fixture contradicts the spec; a design choice would show data about fewer people than the Circle's minimum team size (ADR-0044); or a change would alter a published KPI definition.

## 2. Canonical data model

All views read only these entities. Adapters (section 3) convert each tool's export into them. A field is `null` when the source doesn't provide it; null is never converted to 0. Dates are ISO `YYYY-MM-DD` in UTC.

| Entity | Field | Type | Notes |
|---|---|---|---|
| Person | `person_key` | string | Inside a Circle, one entry per person with one or more IDs (GitHub handle, work email); a row matches on any of them. Outside the Circle (CSV exports, team packs sent on) it is a code: salted SHA-256 of the ID the person was first added with (it stays fixed when IDs are added later), with the Circle's secret, which stays in the team pack the lead keeps. IDs are never displayed in team views, except in a Circle with the each-person view (ADR-0010). _(8 Dec: decided, ADR-0045)_ |
| Person | `team_keys` | string[] | From the tool's team mapping or a CSV import |
| Person | `seniority` | enum \| null | `junior`, `mid`, `senior`, `staff_plus`; self-declared only |
| ToolActivityDay | `person_key`, `tool`, `date` | string | One record per person, tool and day with any activity. `tool` is a slug such as `github-copilot` |
| ToolActivityDay | `surfaces` | enum[] | Subset of `completion`, `chat`, `ide_agent`, `cli`, `cloud_agent`, `code_review_active`, `code_review_passive`, `app`, `other` |
| ToolActivityDay | `credits_used` | number \| null | The tool's own consumption unit; not money |
| ToolActivityDay | `vendor_phase` | string \| null | The tool's own phase label, kept raw for audit; never displayed as the phase |
| RepoActivityDay | `repo_key`, `tool`, `date` | string | One record per repository and day |
| RepoActivityDay | `prs_merged`, `prs_merged_ai_authored`, `prs_merged_ai_reviewed`, `prs_created_by_agent` | int \| null | Counts for that day |
| RepoActivityDay | `min_to_merge_median`, `min_ready_to_first_review_median`, `min_ready_to_first_review_p90`, `min_first_to_final_review_median`, `min_final_review_to_merge_median` | number \| null | Minutes |
| SeatAssignment | `person_key`, `tool`, `assigned_on`, `seat_type` | string | From the tool's seat export |
| CostRecord | `month`, `tool`, `cost_center`, `category`, `amount`, `currency`, `source` | mixed | `category`: `seat`, `usage`, `platform`, `other`. `source`: `billing` or `manual` |
| DeliveryRecord | `team_key`, `week_start` | string | Team-week grain only; no person-level delivery data |
| DeliveryRecord | `repo_key` _(10 Dec, decision 194)_ | string \| null | Empty (the default): the row holds all of the team's repos. Set when the team asks for one row per repo and week (`contoso/Web/portal` for Azure DevOps, `contoso/api` for GitHub). A team total for a week wins over repo rows for the same week |
| DeliveryRecord | `prs_merged`, `pr_size_median`, `pr_size_p90`, `review_hours_median`, `review_hours_p90` _(10 Dec, ADR-0050)_, `lead_time_hours_median`, `deploys`, `change_failure_rate`, `rework_rate`, `incidents`, `vuln_fix_days_median`, `share_new_work`, `reviews_per_reviewer`, `prs_unreviewed` _(13 Dec, decision 229)_ | number \| null | From the CSV kit or collector script. Rates are 0–1 |
| SurveyResponse | `respondent_key`, `team_key`, `date`, `instrument`, `item_id`, `value` | mixed | `respondent_key` is null for anonymous pulses. `instrument`: `pulse` or `self_assessment` _(9 Dec, A0b, decision 158: also `fluency_export`, the AI Engineering Fluency file's stages, with `item_id` the category's question id or `overall`; `respondent_key` is the GitHub handle, or the work email without one; numeric answers are numbers)_ |
| ValueStory | `id`, `team_key`, `title`, `problem`, `value_type`, `cost_low`, `cost_high`, `value_low`, `value_high`, `evidence`, `confidence`, `created_on` | mixed | `value_type`: `cost`, `capacity`, `risk`, `quality`, `revenue` |
| Experiment | `id`, `team_key`, `hypothesis`, `kpi_id`, `baseline`, `target`, `start`, `end`, `stop_rule`, `scale_rule`, `decision` | mixed | `decision`: `open`, `scale`, `stop`, `change` |

_(10 Dec, B4: `RepoActivityDay` is filled from GitHub's repository-level report (`*-repos-1-day`). Review times come from the `pull_request_review_times` entry with `authored_by` and `reviewed_by` both `human`; `review_prs` keeps that entry's `total_merged`, the pull requests the times cover. A project's roster entry is one person: a handle, a work email, or both, ADR-0054.)_

_(8 Dec: add the `Scope` entity from ADR-0039, `Scope { id, kind: team | project | department, members, repos, parent?, baseline? }`; baselines live in the data model, ADR-0038 and ADR-0042.)_

_(8 Dec, ADR-0043: add a `PhaseMapping` record (`tool`, `vendor_label`, `universal_phase`, `rule`, `source_url`, `checked_on`, `version`) and add the mapping version to the phase result. Mappings are data, not code; old versions are kept.)_

## 3. Adapters and the GitHub Copilot mapping

Every tool plugs in through one adapter with the same contract. Views never read raw export fields.

```
interface ToolAdapter {
  tool: string;                       // e.g. "github-copilot"
  canParse(file: File): Promise<boolean>;
  parse(file: File, salt: string): Promise<AdapterResult>;
}
interface AdapterResult {
  activity: ToolActivityDay[];
  repos: RepoActivityDay[];
  seats: SeatAssignment[];             // empty if the file has none
  teams: { person_key: string; team_key: string }[];
  warnings: string[];                  // unknown fields, nulls, skipped rows
}
```

A generic CSV adapter (backlog, second tool) accepts the columns `login, date, tool, surfaces, credits_used` so any tool can be added before it has a native adapter.

**GitHub Copilot mapping (usage metrics API and NDJSON export).** Items marked VERIFY must be confirmed against the [field reference](https://docs.github.com/en/copilot/reference/copilot-usage-metrics/metrics-api-fields) and a real sample before coding.

| GitHub field | Canonical field | Rule |
|---|---|---|
| `user_login` | `person_key` | The handle is one of the person's IDs inside the Circle; no hashing at import. The code is made only for what leaves the Circle (ADR-0045) |
| `day` (1-day reports); `report_start_day`, `report_end_day` (28-day reports) | `date` | Confirmed 8 Dec (V-01). Prefer 1-day reports; 28-day reports contain a record per day in the window |
| `used_chat` | `surfaces += chat` |  |
| `used_agent` | `surfaces += chat` | _(9 Dec, decision 152: agent mode in the chat panel is a conversation, so it counts as chat. GitHub's phases count it the same way.)_ |
| `totals_by_feature[]` entry with `feature: "agent_edit"` | `surfaces += ide_agent` | _(9 Dec, decision 152)_ Agent edits written to files, when any activity count is above 0. GitHub's Phase 1 uses this |
| `used_vscode_agent` | `surfaces += chat` | Nullable; VS Code Agents window. _(9 Dec, decision 152, ADR-0047: counts as chat like `used_agent`; Pair needs `agent_edit`.)_ |
| `used_cli` | `surfaces += cli` |  |
| `used_copilot_cloud_agent` (same value as `used_copilot_coding_agent`) | `surfaces += cloud_agent` | Read either; they carry the same value |
| `used_copilot_code_review_active` / `_passive` | `surfaces += code_review_active` / `code_review_passive` | Null means no signal, not false. _(9 Dec, decision 153: a real export had neither flag on any line; `totals_by_client` "code_review" did not match GitHub's phases, so it is not used.)_ |
| `used_copilot_app` | `surfaces += app` |  |
| `totals_by_feature[]` entry with `feature: "code_completion"` | `surfaces += completion` | Confirmed 8 Dec (V-02): when any of its activity counts is above 0. No `totals_by_feature` means no signal, not "not used" |
| `ai_credits_used` | `credits_used` | Consumption units, not an invoice amount |
| `ai_adoption_phase.phase` (object with `phase`, `phase_number`, `version`) | `vendor_phase` | Kept raw for audit and cross-checks only |
| `used_local_byok` | not imported | Not needed for any KPI |
| `pull_requests.total_merged` | `prs_merged` | Repository-level report |
| `pull_requests.total_merged_created_by_copilot` | `prs_merged_ai_authored` |  |
| `pull_requests.total_merged_reviewed_by_copilot` | `prs_merged_ai_reviewed` |  |
| `pull_requests.total_created_by_copilot` | `prs_created_by_agent` |  |
| `pull_requests.median_minutes_to_merge` | `min_to_merge_median` |  |
| `pull_request_review_times.median_minutes_ready_to_first_review`, `p90_minutes_ready_to_first_review`, `median_minutes_first_to_final_review`, `median_minutes_final_review_to_merge` | matching `min_*` fields | Human reviews only. An empty array means no data, not zero |
| `*-user-teams-1-day` report | `team_keys` | Join on user |
| Seat assignments (Copilot user management API, not in usage metrics) | SeatAssignment | Separate import |
| Billing or premium-request usage report | CostRecord | VERIFY the export format before building the importer |

GitHub's usage metrics may exclude some surfaces, such as Copilot Chat on GitHub.com and GitHub Mobile. VERIFY coverage, and show a note in the UI where a surface isn't counted.

_(9 Dec: a real per-user export (28 days, used locally only, never committed) confirms `pull_requests` with `total_created`, `total_reviewed`, `total_merged`, `total_created_by_copilot`, `total_reviewed_by_copilot`, `total_merged_created_by_copilot` and `total_merged_reviewed_by_copilot` on about one line in six, and `ai_adoption_phase` values "No Cohort" (phase_number 0), "Phase 1", "Phase 2", "Phase 3", version "v1". V-15 still needs GitHub's field reference before KPIs use it.)_

_(8 Dec: per-user rows may now carry a `pull_requests` object (created, reviewed, merged), reported 4 Dec 2026 but not yet in the field reference: VERIFY as V-15 before mapping it. The organisation report's `totals_by_ai_adoption_phase` (`total_pull_requests_merged`, `users_in_phase_28d`) feeds OUT-01 by phase cohort: VERIFY as V-16.)_

## 4. Phase classification

Each person gets one phase per tool per 28-day window, computed from canonical `surfaces` only. The rules mirror GitHub's engagement rule so Copilot results stay comparable: a surface counts as **engaged** when it was used on at least 2 distinct days in the window, and the person gets the highest phase they reach.

```
const ENGAGED_DAYS = 2;
// Active and passive code review are one feature (ADR-0046).
const DELEGATE_FEATURES = [["cli"], ["cloud_agent"], ["code_review_active", "code_review_passive"]];

function classifyPhase(days: ToolActivityDay[], windowEnd: string): 0 | 1 | 2 | 3 | 4 {
  const inWindow = days.filter(d => d.date > minusDays(windowEnd, 28) && d.date <= windowEnd);
  const engaged = (...s: Surface[]) =>
    new Set(inWindow.filter(d => d.surfaces.some(x => s.includes(x))).map(d => d.date)).size >= ENGAGED_DAYS;

  const delegateCount = DELEGATE_FEATURES.filter(f => engaged(...f)).length;
  if (engaged("app") || delegateCount >= 2) return 4;           // Orchestrate
  if (delegateCount === 1) return 3;                             // Delegate
  if (engaged("ide_agent")) return 2;                            // Pair
  if (engaged("completion") || engaged("chat")) return 1;        // Assist
  return 0;                                                      // Not engaged
}
```

Edge rules:

- ~~`code_review_passive` never counts toward a phase~~ _(8 Dec, ADR-0046: active and passive code review are one Delegate feature, as GitHub counts them. Automatic review on every PR is delegation that has become routine.)_
- GitHub classes Copilot CLI as an agent surface (Delegate), even though CLI sessions can be interactive. The tool follows GitHub; changing this needs an ADR. _(8 Dec: D-02 decided, keep GitHub's rule, decision 133.)_
- Chat-only users are phase 1 here but "No Cohort" in GitHub's phases. This is the one intended difference.
- For Copilot data, compare the result with `vendor_phase`: tool phase 0 ↔ No Cohort (except chat-only users), 1 and 2 ↔ Phase 1, 3 ↔ Phase 2, 4 ↔ Phase 3. Log mismatches as warnings; never overwrite the computed phase.

| Test | Activity in the 28-day window | Expected phase |
|---|---|---|
| P-01 | completion on 5 days | 1 Assist |
| P-02 | chat on 1 day only | 0 Not engaged |
| P-03 | chat on 3 days, ide_agent on 2 days | 2 Pair |
| P-04 | completion on 10 days, ide_agent on 1 day | 1 Assist |
| P-05 | cloud_agent on 2 days | 3 Delegate |
| P-06 | ide_agent on 15 days, cloud_agent on 2 days | 3 Delegate |
| P-07 | cli on 2 days, code_review_active on 3 days | 4 Orchestrate |
| P-08 | app on 2 days | 4 Orchestrate |
| P-09 | code_review_passive on 20 days, nothing else | 3 Delegate _(was 0 before ADR-0046)_ |
| P-10 | cloud_agent on 2 days, both 30+ days before window end | 0 Not engaged |

_(8 Dec, ADR-0043: the classification runs per tool. Add the reach rule — a person's overall phase is the highest phase in any tool, with the tool named — and the median rule for teams; phases are never averaged. Every translated vendor label shows its mapping version, for example "GitHub phases, May 2026". Chat-only users are Assist: D-08 decided, decision 134.)_

| Test | Activity in the 28-day window | Expected |
|---|---|---|
| P-11 | Copilot: completion on 10 days; Claude Code: background tasks on 3 days | Copilot 1 Assist, Claude Code 3 Delegate, reach 3 Delegate (Claude Code); never 2 |
| P-12 | Team of 5 with phases 0, 1, 1, 3, 4 | Single number: median 1 Assist, labelled "median" |
| P-13 | Computed phase 1, GitHub label Phase 2 | Both kept, mismatch warning count +1, no value changed |

### How other tools count phases (checked 8 Dec 2026, step A0a)

No vendor publishes a phase formula across tools; GitHub is the only one with per-person phases. This hub uses one formula on its 0–4 scale and maps each tool's signals to the same surfaces in its adapter (ADR-0042, ADR-0043). The Claude Code and Cursor columns are proposals for the second-tool adapter (V-12 to V-14), not built yet.

| Phase | This hub (any tool) | GitHub Copilot | Claude Code (Analytics API) | Cursor (daily usage export) |
|---|---|---|---|---|
| 0 Not engaged | No surface on 2+ days in 28 | No Cohort | no phases | no phases |
| 1 Assist | completion or chat | Phase 1 (completions); chat-only is No Cohort | none (no completions) | accepted tabs, chat, Cmd-K |
| 2 Pair | ide_agent: agent edits written to files (`agent_edit`) | also Phase 1 (agent edits count with completions) | any session (it edits files) | Composer and agent requests |
| 3 Delegate | one of cli, cloud_agent, code review (active or passive, ADR-0046) | Phase 2: same | remote sessions (`is_remote`) | Bugbot; the background agent is not in the export |
| 4 Orchestrate | app, or 2+ Delegate surfaces | Phase 3: same | no signal for parallel sessions | no signal |

Deliberate differences from GitHub, each shown in the count of people where the labels differ: chat-only people are Assist (D-08); agent mode in the editor is Pair, not Phase 1 (ADR-0043). Passive code review counts as GitHub counts it (ADR-0046). Wider frameworks describe the same idea, how much work goes to AI: JetBrains Research's five levels of delegation per task, and GitLab's six-stage maturity ladder for teams, not people.

Sources: [GitHub AI adoption phases](https://docs.github.com/en/copilot/reference/copilot-usage-metrics/ai-adoption-phases), [Claude Code Analytics API](https://platform.claude.com/docs/en/manage-claude/claude-code-analytics-api), [Cursor daily metrics as listed by DX](https://docs.getdx.com/schema/cursor_daily_user_metrics), [JetBrains levels of AI delegation](https://blog.jetbrains.com/research/2026/09/levels-of-ai-delegation/), [GitLab maturity ladder](https://about.gitlab.com/ai-native-playbook/about/maturity-ladder/).

## 7. Self-assessment

All items ask about the **last two weeks**. A person can retake it at most once a month. Scores are computed in the browser.

**Agentic fluency items** (0 never, 1 monthly, 2 weekly, 3 several times a week, 4 daily):

| ID | Item |
|---|---|
| F1 | I hand the agent a whole task (an issue or a spec) instead of writing the code myself |
| F2 | I write or update repo instructions, prompt files or skills so the agent follows our conventions |
| F3 | I connect the agent to tools or context (MCP servers, docs, tickets) |
| F4 | I run more than one agent session or cloud agent task in parallel |
| F5 | I use AI code review and check its findings rather than accepting them |
| F6 | I choose the model on purpose for the task |
| F7 | I tried an AI feature I had never used before (last 30 days) |
| F8 | When the output is wrong, I change the context or task framing rather than giving up |

**Engineering fundamentals items** (0 rarely true … 4 always true). The short senior version uses B1, B2 and B4 only.

| ID | Item |
|---|---|
| B1 | I can explain every line I merge, including code the agent wrote |
| B2 | I break a problem into steps and decide the design before generating code |
| B3 | I write or ask for tests that would catch a wrong answer, not just tests that pass |
| B4 | My PRs are small enough for a colleague to review in under 30 minutes |
| B5 | My AI-assisted PRs pass review without major rework (question bank 3; before: "Reviewers rarely send my AI-assisted PRs back for rework") |
| B6 | I notice when generated code breaks an architecture rule or a security practice |

**Quick pass** _(8 Dec, ADR-0037)_: a first visit asks F1, F2, F6, B1, B4 and B5 and shows a provisional result; "Sharpen this result" asks the rest. D-05 confirms or swaps the six. _(9 Dec, B1a, decision 166: the six and the thresholds as drafted, marked initial, in `src/data/self-check.ts`; question ids `af1`–`af8`, `eb1`–`eb6` (decision 169).)_

**Learning item** (shown in the learning card, not scored): L1 "When AI writes code I don't understand, I ask it to explain before I keep it." Anthropic's trial found that people who used AI this way kept their learning.

**Scoring.** Each axis score = sum of answers ÷ (4 × number of items answered) × 100, rounded. Fluency stage: Skeptic 0–24, Explorer 25–49, Collaborator 50–74, Strategist 75–100. Fluency is "high" at 50+; fundamentals are "strong" at 60+. **These thresholds are initial and unvalidated.** Keep them in one config file and show "initial thresholds" in the UI.

| Fundamentals | Fluency | Quadrant name | Next-step content |
|---|---|---|---|
| Strong | High | Lead and orchestrate | Run agents in parallel, write shared skills, become a champion, mentor someone |
| Strong | Early | Go agentic | Agent mode on a real ticket, one cloud agent task, a peer demo |
| Developing | High | Strengthen foundations | Smaller PRs, test-first habits, pair reviews; slow down before scaling up |
| Developing | Early | Grow step by step | Mentoring and protected learning time; use AI to explain code before using it to write code |

_(11 Dec, B5a, ADR-0057: `/me` also asks "More questions", the four answers the KPIs need (EXP-01 to EXP-04, question bank 3) and four about the person's situation (typical month; optional: what would help, biggest win, biggest frustration). The 42 questions of the old Self-assessment are no longer asked.)_

_(11 Dec, B5a PR 2, ADR-0058: the quadrant next-step content above is now tips with rules on the answers, More questions and the person's files, in one "Your tips" card on `/me`; each tip names what picked it. The old Self-assessment and Profile & tips tabs are gone; invite links open `/me`.)_

**Privacy.** Raw answers stay in the person's browser and their own profile file. A team pack may include the person's quadrant and stage only if they tick a consent box each time they share. _(11 Dec, B3c: the tick sits in the profile file dialog, unticked each time; the file and the pack the lead keeps then hold `sharedResult` (day, result, Fluency stage), never a copy sent on; `/team` shows counts per result from 3 or more who shared, or the Circle's team size if larger, never who. Decisions 213, 214.)_ The self-report vs telemetry comparison appears only in the person's own view.

## 8. Privacy and anti-gaming rules

Each rule lives in shared code that every view calls, and each has a unit test. A view that bypasses these functions fails review.

1. **Minimum team size.** One function, `guardAggregate(values, kind)`, returns `null` with a reason when the team is under the Circle's minimum team size (ADR-0044: 5 by default, a Circle can lower it to 1, 2 or 3), or when a PR ratio has fewer than 20 merged PRs. When a Circle lowers it, teams under 5 people are shown with the low-confidence label (decision 46). Every KPI goes through it. _(8 Dec: ADR-0032 and ADR-0044, decisions 125 to 127.)_
2. **No back-calculation.** Teams under the minimum team size go into one "Small teams combined" row; if that row is still under it, the next smallest team joins it, so no team can be worked out by subtracting the others from the total (ADR-0044).
3. **Pseudonymise what travels.** _(8 Dec: decided, ADR-0045.)_ Inside a Circle a person can have several IDs (GitHub handle, work email) and the lead pairs them by hand (ADR-0021, ADR-0033). CSV exports and team packs sent on to someone else carry one code per person, never a handle, email or name. The Circle's secret stays in the team pack the lead keeps; a pack sent on is a separate copy with codes only.
4. **No ranking.** No leaderboards and no sorting by a person-level metric in any view. Person rows appear only in a Circle whose creator chose the each-person view (ADR-0010), and then in alphabetical order. Team comparisons are sorted alphabetically.
5. **Usage is diagnostic, never a target.** No goal-setting on Adoption, Depth or credit KPIs (ADO-01 to ADO-03, DEP-01 to DEP-03, INV-05). Goals are allowed only on Outcome and Experience KPIs (8 Dec, D-10: one exception, a private personal phase goal the developer sets on /me, never shown to managers or counted in team numbers; no team phase goals). Usage tiles carry the caption "diagnostic signal, not a performance measure". Atlassian's 2026 survey found 41% of developers use AI more than needed because they feel it's expected.
6. **Safe exports.** A team pack sent on, and the CSV export, hold a code per person and picked answers only: no names, handles, work emails, typed text, project rosters or the Circle's secret, and no costs while "Costs per team" is off (ADR-0040, ADR-0045, decision 206). Every board that reads it still applies rule 1. It is schema-checked when it is loaded. _(10 Dec, B3b: was "only aggregates", which no pack ever was: a department roll-up needs per-person rows to apply rule 1 across teams.)_
7. **Licence review.** A named list of idle seats is available only through an explicit "licence review export" with a confirmation step. It is never part of a team pack or a dashboard.
8. **No network.** A CI test fails if the app makes any network call other than the existing analytics on the public build. _(8 Dec: public build; self-hosted rule deferred.)_
9. **File age.** Imported files and team packs show their date, and the DPIA template (R4) states the retention period.

## 9. Acceptance tests

The phase tests P-01 to P-10 in section 4 are also required. Numbers in these tests are worked examples; the code must reproduce them exactly.

| ID | Given | When | Then |
|---|---|---|---|
| AT-01 | A Copilot record where `used_copilot_code_review_active` is null | The adapter parses it | No `code_review_active` surface is added, a warning is logged, and no value is set to 0 |
| AT-02 | A team with 4 active people and the default minimum of 5 | Any person-based KPI is shown for that team | The tile says "Not enough data" and shows no number; with the minimum lowered to 1, the number shows with the low-confidence label and the head count |
| AT-03 | A department with teams A (12 people), B (9) and C (3), the default minimum of 5, with the total shown | The team breakdown renders | C has no row of its own; it is too small to combine alone, so B joins it in "Small teams combined (2 teams, 12 people)"; the total counts everyone |
| AT-04 | OUT-01 is shown on any card | The card renders | OUT-04 and OC-03 appear in the same card, or a "pair missing: import delivery data" note does |
| AT-05 | A ratio computed from a Solid input and an Estimated input | Its label is set | The label is Estimated |
| AT-06 | Monthly cost 10,000, 100 engaged people, loaded hourly cost 60 | Break-even hours are computed | The result is 0.38 hours per person per week (10,000 ÷ (100 × 60 × 4.33)), labelled per the open ROI decision (the repo labels typed costs Solid, ADR-0004) |
| AT-07 | No realisation range r has been entered | The ROI section renders | Only break-even hours show; the ROI range asks for r and shows no number |
| AT-08 | A month with 14 merged PRs in scope | INV-03 is computed | "Not enough data" is shown |
| AT-09 | Fluency answers F1–F8 = 4, 2, 0, 0, 3, 2, 1, 4 and fundamentals B1–B6 = 3, 3, 2, 4, 3, 2 | Scores are computed | Fluency 50 (Collaborator, high), fundamentals 71 (strong), quadrant "Lead and orchestrate" |
| AT-10 | Short senior version with B1 = 4, B2 = 3, B4 = 2 | The fundamentals score is computed | 75 |
| AT-11 | A team pack is saved to send on (ADR-0045) | The file is inspected | It contains no login, email or display name, only codes, and no typed answers (wins, frustrations, notes, value stories) or project rosters. Picked answers stay, so time saved still adds up (decision 206) |
| AT-12 | An export file with an unknown field | It is imported | The import succeeds and the field is listed in warnings |
| AT-13 | Three teams named Zeta, Alpha and Mid with different values | A cross-team chart renders | Bars appear in the order Alpha, Mid, Zeta |
| AT-14 | A person computed as phase 3 whose `vendor_phase` is Phase 1 | Classification runs | Phase 3 is kept and a mismatch warning is logged |
| AT-15 | Every board (8 Dec: was "the overview page") | It renders with full sample data | No lines-of-code or acceptance-rate value appears |
| AT-16 | The app is used offline with the self-hosted build (when unparked) | Any view is opened | No network request is made |

_(8 Dec, ADR-0043: two tests added.)_

| ID | Given | When | Then |
|---|---|---|---|
| AT-17 | Phase data for two or more people or tools | Any chart or tile renders | No mean phase appears anywhere; a single number is the median, labelled "median" |
| AT-18 | A chart using a vendor translation (e.g. GitHub's phases) | It renders | Its footnote names the mapping version, e.g. "GitHub phases, May 2026" |

## 10. Open items to verify

Each item blocks the release shown. _(8 Dec: releases map to the new steps: R1 → A0, R2 → O1 and B3, R3 → B1, R4 and R5 → backlog. V-11 to V-16 are in section 11.)_ Resolve it with a real sample or the official docs, and record the answer in an ADR.

| # | Question | Blocks | How to resolve |
|---|---|---|---|
| V-01 | What is the per-record date field in Copilot per-user 1-day reports? | R1 | Field reference page and a real NDJSON sample. _(8 Dec, A0a: `day`, `YYYY-MM-DD`, from the field reference and example schema; the synthetic samples use it.)_ |
| V-02 | Which field signals code-completion use per user, since the `used_*` flags don't include it? | R1 | Code-generation section of the field reference. _(8 Dec, A0a: a `totals_by_feature` entry with `feature: "code_completion"` and any activity count above 0; GitHub's phases use this dimension and not `code_acceptance_activity_count`.)_ |
| V-03 | Which Copilot surfaces are missing from usage metrics (for example Chat on GitHub.com, GitHub Mobile)? | R1 | GitHub docs; add a coverage note in the UI. _(8 Dec, A0a: IDE metrics leave out Copilot Chat on GitHub.com and GitHub Mobile; the note is in the usage panel. `ai_adoption_phase` is an object, for example `{"phase": "Phase 2", "phase_number": 2, "version": "v1"}`, default "No Cohort".)_ |
| V-04 | What is the format of the seat assignment export? | R2 | Copilot user management API docs |
| V-05 | What does the billing or premium-request report contain, and does it include token-cap hits and overage fees? | R2 | A real billing export |
| V-06 | How do the collector script and CSV kit define `rework_rate` and `share_new_work`, given that work-item tags differ by team? | R2 | ADR with a default definition plus a team-level override _(10 Dec, O1: accepted in ADR-0052, `rework_rate` by git as OC-03 says, `share_new_work` from work item types with a team override; both empty until Azure Boards and Jira)_ |
| V-07 | Is a median of daily medians good enough for review times, or should values be weighted by merged PR counts? | R2 | Compare both on sample data; document the choice _(10 Dec, O1: the plain median of weekly medians, not weighted; ADR-0051)_ |
| V-08 | Do the self-assessment thresholds place people sensibly? | After R3 | Collect consented, anonymous pairs of scores and telemetry phases; review after 100 or more |
| V-09 | Is the full SEI AI Adoption Maturity Model published, and does it change the levels? | R4 | SEI website |
| V-10 | Which second tool should R5 support? | R5 (the second-tool Backlog row in `docs/planning/plan.md`) | Ask users through the repo's issues |

## 11. Checks and decisions that gate the steps

V items are facts an agent can check against a real export or official docs; D items are decisions for people, recorded in an ADR or the decision log.

| ID | Type | Question | Gates | Who |
|---|---|---|---|---|
| — | Decided 8 Dec | Matching people: several IDs per person inside a Circle, one code outside it (ADR-0045) | A0 | — |
| — | Decided 10 Dec | ROI realisation share r with no default; typed costs stay Solid. The board's reader types it on `/value`, in words, never "r" (decisions 119, 201) | B3 | — |
| D-01 | Decided 10 Dec | Privacy stance: ship project numbers with the current rules (codes outside the Circle, N people minimum, opt-in sharing) without a data protection officer; the board names what a works council may still ask (decision 185, ADR-0054) | B4 | — |
| D-02 | Decided 8 Dec | Copilot CLI counts as Delegate, GitHub's rule (ADR-0043, decision 133) | A0 | — |
| D-03 | Decided 10 Dec | Azure DevOps first, then GitHub; Jira later. A script counts on the user's machine and one agent skill runs it (decision 182) | O1 | — |
| D-04 | Decided 10 Dec | Who supplies the loaded hourly cost and the realisation share r: the board's reader types both, the hourly cost per team on Investment (on `/value` since B5b, decision 224) and the share once on `/value`, and asks finance or controlling for a figure if they have one (decision 201) | B3 | — |
| D-05 | Decided 9 Dec | Quick-pass and full self-assessment wording and thresholds, tested with 5–10 developers including juniors | B1 | Pilot developers |
| D-06 | Decision | Who writes and maintains the playbook cards | B2 | Champions, engineering managers |
| D-08 | Decided 8 Dec | The five phase names as drafted; chat-only users are Assist (ADR-0043, decision 134) | A0 | — |
| D-09 | Decided 9 Dec | "How GitHub classifies you": on the developer's own page; team views show counts per GitHub phase, never who (decision 167, ADR-0049) | B1 | — |
| D-10 | Decided 8 Dec | A private personal phase goal on `/me`; no team phase goal (ADR-0043) | B1, B2 | — |
| V-01 to V-03 | Check | Per-record date field; the completion signal; surfaces the usage metrics leave out (section 10) | A0 | Agent, with a real export |
| V-04 to V-07 | Check | Seat export format; billing report contents; default rework and new-work definitions; median of daily medians vs PR-weighted | O1, B3 | Agent; V-06 with pilot teams |
| V-08 | Check | Calibrate self-assessment thresholds with 100+ consented score and telemetry pairs | After B1 | Agent, with consent |
| V-11 | Check | GitHub mapping against a real export: how chat-only users appear, and whether the phase field and surface flags always agree | A0 | Agent |
| V-12 | Check | Claude Code: can analytics separate interactive (Pair) from background or headless (Delegate) use, per person per day? | Second tool | Agent |
| V-13 | Check | Cursor: does the Admin or Analytics API split agent use from chat and Tab per person per day; is there a background-agent signal? | Second tool | Agent |
| V-14 | Check | Do Gemini Code Assist, Microsoft 365 Copilot or others publish per-person phases or comparable signals? | Second tool | Agent |
| V-15 | Check | Do per-user report rows carry `pull_requests` (created, reviewed, merged)? | ADR-0041, B3 | Agent |
| V-16 | Check | Organisation report: `totals_by_ai_adoption_phase` with `total_pull_requests_merged` and `users_in_phase_28d` in the NDJSON export. _(10 Dec, B3a: yes, in the organisation and enterprise 1-day and 28-day reports, per GitHub phase, with `total_engaged_users` and `avg_pull_requests_merged`; per-user reports have none. GitHub repos only, so OUT-01 on `/value` comes from the delivery file, decision 203)_ | B3 | Agent |
| V-17 | Check | Is `agent_edit` (in `totals_by_feature`) in GitHub's field reference, and does GitHub's Phase 1 use it? Seen in a real export on 9 Dec (ADR-0047). _(9 Dec, A0b: yes. The reference lists it as a value of the `feature` dimension and counts "agent edits written directly to files" for Phase 1; agent mode questions record `chat_panel_agent_mode`, not `agent_edit`. Decision 154)_ | A0b | Agent |

The V checks need a real export. Cloud sessions cannot download GitHub files, and real exports never go into the repo (ADR-0025): Mohamed checks a real export on his machine, or shares only the field names.

## 12. Answers to the open decisions (decision log 117–120, 132–134)

| Question | Proposed answer | Why |
|---|---|---|
| Matching people (decided, ADR-0045) | Inside a Circle, several IDs per person (GitHub handle, work email); outside it, one code per person, the same in every tool | Other tools name people by email; leads keep pairing by hand, and only codes travel |
| Copilot CLI (D-02, decided) | Delegate, following GitHub's rule, shown through the translation layer | Keeps Copilot results comparable with GitHub's phases; a change later is one mapping version |
| ROI share r | No default; no ROI range until the person sets it. _(Decided 10 Dec, decision 201: typed on `/value` as "Share of saved time that becomes delivered work", quick picks 25, 50, 75%, none picked)_ | "Time saved isn't value realised" (Gartner) and the METR perception gap |
| Phase names (D-08, decided) | As drafted: 0 Not engaged, 1 Assist, 2 Pair, 3 Delegate, 4 Orchestrate; chat-only users are Assist | Plain words that describe the work handed over, not skill |

## Background from the Evidence base

### Frameworks the tool builds on

The tool's value chain combines four public frameworks without depending on any one of them. Each covers a part the others miss.

| Framework | What it contributes | Where it sits in the tool | Limitation |
|---|---|---|---|
| [DX AI Measurement Framework](https://getdx.com/ai-measurement-framework/) | Three dimensions, **utilization, impact, cost**, in the order organisations meet them. Paired with DX Core 4 (change failure rate, PR throughput, perceived delivery speed, developer experience) | Adoption and Depth = utilization; Output and Outcome = impact; Investment = cost | Built for DX's commercial platform; the metrics are public, the benchmarks are not |
| [GitHub Engineering System Success Playbook (ESSP)](https://wellarchitected.github.com/library/productivity/recommendations/engineering-system-metrics) | Business outcomes on top, resting on quality, velocity and developer happiness: 12 metrics, with explicit warnings about gaming | Outcome and Experience stages; the "paired metrics" rule | Velocity metrics such as PRs merged per developer are meant for workflow health, not comparison |
| [GitHub Copilot AI adoption phases](https://docs.github.com/en/copilot/reference/copilot-usage-metrics/ai-adoption-phases) | Official phases: 1 code first, 2 one agent surface, 3 multi-agent, assigned from use on at least 2 days in 28 | Depth stage, read directly from the export | Copilot-specific; other tools need their own mapping |
| [DORA AI Capabilities Model](https://cloud.google.com/blog/products/ai-machine-learning/introducing-doras-inaugural-ai-capabilities-model) | Seven conditions that amplify AI's benefit: clear AI stance, healthy data, AI-accessible internal data, strong version control, small batches, user-centric focus, quality internal platforms | Team readiness checklist next to the bottleneck view | Survey-based and correlational (see the grades); a checklist, not a score |
| Gartner software-engineering AI research (2026 abstracts) | A value pyramid that pushes capacity toward innovation, not only cost; ROI through value stream mapping; contribution metrics for agents | Value stories, the bottleneck view, and future agent metrics | Paywalled; only titles and summaries were checked |

What no framework provides is a way for a single developer to assess themselves privately. That is the gap this tool's self-assessment fills.

### What teams that measured AI value had in common

Teams that measured successfully all did the same four things: **set a baseline, compared users with non-users or before with after, paired speed with quality, and funded enablement once licences alone stalled.** The published studies behind this are in `docs/metric-definitions.md` Part 3, References.

GitHub's own rollout guidance suggests a pilot exit test: [more than 40% of active trial users would be "very disappointed" to lose Copilot](https://resources.github.com/learn/pathways/copilot/essentials/measuring-the-impact-of-github-copilot). It is a simple sentiment threshold the tool can show next to telemetry.

### Design principles drawn from the evidence

1. **Measure the flow, not the tool.** Gains shrink between commit and release (NBER, Faros), so the tool's headline sits at Outcome, not Output.
2. **Never show speed without quality.** Each throughput number carries PR size, review time, rework or change failure rate.
3. **Compare like with like.** Compare a team with itself over time, or a matched cohort (users vs non-users, waves of a rollout). Never rank teams against each other.
4. **Self-reports are estimates.** People misjudge their own speed (METR), so time saved is shown next to telemetry, never as ROI on its own.
5. **Cost is a stage, not a footnote.** Spend, cost per outcome and a forecast sit up front, because CIOs now face cost pressure (Gartner). _(8 Dec: changed by ADR-0035 and ADR-0040: cost sits beside value as context and is hidden by default.)_
6. **Agree the value and the stop rule before starting.** Value stories name a P&L line, and experiments carry stop or scale criteria (Gartner, BCG).
7. **Depth over seats.** Phase and frequency of use explain more than licences (GitHub phases, Apollo.io, NBER).
8. **Segment by context.** Juniors vs seniors and greenfield vs legacy work behave differently (Cui et al., Stanford).

### Measuring across tools, starting with Copilot

The KPIs are defined in terms any AI tool can supply: utilization (active days, depth), impact (output, outcome, experience) and cost (spend per user and per outcome). Each tool plugs in through a **data adapter** that maps its export onto those terms. GitHub Copilot is the first adapter, because its export already provides per-user adoption phase, AI credit use and repository-level PR and review timings. Other tools (Claude Code, Cursor, internal agents) can start with a simple CSV adapter (user, day, tool, active, depth signal, spend) until native exports exist. Delivery and business outcomes stay tool-neutral, which lets an organisation see one value picture across one AI bill.

### What the evidence does not settle yet

- **A direct revenue link isn't the test.** No study traces AI coding tools straight to revenue, and the tool doesn't try to. It shows the engineering gains instead: productivity, backlog, technical debt, security fixes and learning.
- **Agent-era evidence is young.** The NBER and METR 2026 studies are recent, and their figures shift with each model generation, as NBER's own revision shows. Benchmarks in the tool should carry a date.
- **There is no agreed way to normalise PRs** for size or complexity. Cohort and before/after comparisons are the current best practice; an LLM-judged complexity score is an option, not a standard.
- **Long-term maintainability** is unclear. Early academic and vendor data point to more debt; the size of the effect over years is unknown.
- **The two-axis self-assessment is not validated yet.** The tool could check it against telemetry over time, with consent, and publish the result. That would be a real contribution to the field.
