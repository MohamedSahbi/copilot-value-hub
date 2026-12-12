# Architecture decision records

Read this index first, then open only the ADRs you need. One file per decision; what an accepted ADR decides is never rewritten, a new ADR supersedes it (ADR-0001). Only a wording-only edit the owner approves, recorded in the decision log, may be made in place (ADR-0034).

| ID | Title | Status | Tags |
|---|---|---|---|
| [ADR-0001](0001-record-decisions-as-adrs.md) | Record decisions as one ADR file each, with an index | Accepted, amended by ADR-0034 | process, agents |
| [ADR-0002](0002-three-levels-of-use.md) | Three levels of use: developer, team, department or company | Accepted, amended by ADR-0037 | scope, audience |
| [ADR-0003](0003-value-chain-and-experience-lens.md) | Value is shown as a five-step chain with an Experience lens | Accepted | value, analytics, charts |
| [ADR-0004](0004-costs-and-roi-as-a-range.md) | Cost inputs, and ROI shown as a range with a confidence label | Accepted | value, cost, roi |
| [ADR-0005](0005-data-sources-and-optionality.md) | Data sources: assessment always, usage export and Fluency optional | Accepted | data, privacy |
| [ADR-0006](0006-static-site-no-maintainer-backend.md) | Static website only; the maintainer never hosts anyone's data | Accepted | architecture, hosting, privacy |
| [ADR-0007](0007-two-ways-to-run.md) | Two ways to run it: public try-out site and self-hosted | Accepted | hosting, deployment |
| [ADR-0008](0008-circles.md) | Circles: one shared link where a team uploads together | Accepted | collaboration, naming |
| [ADR-0009](0009-self-hosted-storage.md) | Self-hosted storage: Azure Blob share links in v1, Entra sign-in in v2 | Accepted | storage, security, self-hosted |
| [ADR-0010](0010-visibility-chosen-openly.md) | Individual or team-level view is chosen openly when a Circle is created | Accepted | privacy, ethics, ux |
| [ADR-0011](0011-smallest-group-size.md) | Smallest group: 3 for department views, none for a lead's own team | Superseded by ADR-0032 | privacy, analytics |
| [ADR-0012](0012-history-and-cadence.md) | History through team packs or dated files; reassess every 6 weeks | Accepted | history, trends |
| [ADR-0013](0013-department-roll-up.md) | Department view rolls up several teams | Accepted | scope, analytics |
| [ADR-0014](0014-splitting-usage-data-per-team.md) | Splitting the enterprise usage export per team in the browser | Accepted | data, admin |
| [ADR-0015](0015-sections-on-or-off.md) | Sections can be switched on or off per Circle | Accepted, amended by ADR-0059 | configuration |
| [ADR-0016](0016-question-bank.md) | One versioned question bank, overridable with one JSON file | Accepted, amended by ADR-0057 | content, assessment |
| [ADR-0017](0017-tips.md) | Tips live in the repo, are checked monthly, and copy out as a checklist | Accepted, amended by ADR-0058 | content, growth |
| [ADR-0018](0018-developer-profile-file.md) | The developer's profile file: full preview, editable self-assessment, context notes | Accepted | privacy, data, ux |
| [ADR-0019](0019-trust-model.md) | Trust model: a coaching tool, not an audit tool | Accepted | security, data, ethics |
| [ADR-0020](0020-privacy-pack.md) | A privacy pack for works councils and GDPR | Accepted | privacy, compliance, adoption |
| [ADR-0021](0021-matching-people.md) | Matching people across files by GitHub handle, kept simple | Accepted, amended by ADR-0045 | data, identity |
| [ADR-0022](0022-browser-keeps-almost-nothing.md) | The browser keeps only the handle and preferences | Accepted | privacy, storage |
| [ADR-0023](0023-language.md) | English first, ready for translation | Accepted | i18n |
| [ADR-0024](0024-usage-statistics.md) | Usage statistics with GoatCounter on the public site only | Accepted | analytics, privacy |
| [ADR-0025](0025-personal-open-source.md) | Personal open-source project under MIT, named copilot-value-hub | Accepted | governance, licence |
| [ADR-0026](0026-tech-stack.md) | Tech stack: a small static React app, with the demo's extras removed | Accepted | architecture, frontend, security, maintenance |
| [ADR-0027](0027-file-formats-and-parsers.md) | Versioned file formats and tolerant parsers | Accepted | data, formats |
| [ADR-0028](0028-browser-security.md) | Browser security rules | Accepted | security |
| [ADR-0029](0029-metric-definitions.md) | One document defines every formula | Accepted, amended by ADR-0036 | analytics, transparency |
| [ADR-0030](0030-releases-for-self-hosters.md) | Versioned releases for self-hosters | Accepted | release, self-hosted |
| [ADR-0031](0031-pr-reviewer-agent.md) | Every PR gets an independent reviewer agent before human review | Accepted, amended by ADR-0048 | process, agents, review |
| [ADR-0032](0032-group-floors-are-a-circle-setting.md) | Group floors are a Circle setting | Accepted, supersedes ADR-0011; defaults and small-team display superseded by ADR-0044 | privacy, analytics, ux |
| [ADR-0033](0033-the-circle-knows-its-lead-and-members.md) | The Circle knows its lead and members | Accepted | privacy, ux, data |
| [ADR-0034](0034-wording-only-edits-of-accepted-adrs.md) | Wording-only edits of accepted ADRs | Accepted, amends ADR-0001 | process, agents |
| [ADR-0035](0035-measure-value-and-progress-not-spend.md) | Measure added value and progress, not spend | Accepted | positioning, product |
| [ADR-0036](0036-the-28-kpis-are-the-catalogue.md) | The 28 KPIs are the catalogue, and the repo holds them | Accepted, amends ADR-0029 | metrics, governance |
| [ADR-0037](0037-first-visit-asks-one-question.md) | First visit asks one question; one route per board | Accepted, amends ADR-0002 | ux, navigation |
| [ADR-0038](0038-progress-against-own-baseline.md) | Headlines show progress against the team's or project's own baseline | Accepted | metrics, ux |
| [ADR-0039](0039-one-scope-entity.md) | One Scope entity; a project is repos plus a roster | Accepted | data model, projects |
| [ADR-0040](0040-cost-view-hidden-by-default.md) | Cost view is hidden by default | Accepted | privacy, metrics |
| [ADR-0041](0041-merged-prs-replace-lines-added.md) | Merged PRs replace lines added in "Credits vs output" | Accepted, amended 10 Dec (decision 203) | metrics |
| [ADR-0042](0042-one-adapter-interface.md) | Every source goes through one adapter interface | Accepted | architecture |
| [ADR-0043](0043-one-universal-phase-scale.md) | One universal phase scale for every AI tool | Accepted | metrics, multi-tool |
| [ADR-0044](0044-hide-teams-under-5-by-default.md) | Hide teams with fewer than 5 people by default, and combine them | Accepted, supersedes ADR-0032's defaults and how small teams are shown | privacy, analytics, ux |
| [ADR-0045](0045-one-person-many-ids-one-code.md) | One person, many IDs inside a Circle, one code outside it | Accepted, amends ADR-0021 | data, identity, privacy, multi-tool |
| [ADR-0046](0046-passive-code-review-is-delegation.md) | Passive code review counts toward Delegate, as GitHub counts it | Accepted | metrics, multi-tool |
| [ADR-0047](0047-pair-means-agent-edits.md) | Pair means agent edits written to files | Accepted, amends ADR-0043's GitHub mapping | metrics, multi-tool |
| [ADR-0048](0048-fewer-lighter-review-rounds.md) | Fewer and lighter review rounds | Accepted, amends ADR-0031 | process, agents, review |
| [ADR-0049](0049-github-label-on-your-own-page.md) | GitHub's phase label shows on your own page; team views show counts only | Accepted, amends ADR-0043 | privacy, metrics, ux |
| [ADR-0050](0050-delivery-file-made-by-a-script-an-agent-skill-runs.md) | The delivery file is made by a script that an agent skill runs | Accepted, amended by ADR-0055 | data, architecture, outcomes, agents |
| [ADR-0051](0051-weekly-medians-for-review-time-and-pr-size.md) | Review time and PR size over 4 weeks are the median of weekly medians | Accepted | metrics |
| [ADR-0052](0052-default-rework-and-new-work-definitions.md) | Default definitions for rework and new work | Accepted | metrics, outcomes |
| [ADR-0054](0054-who-counts-on-a-board.md) | Who counts on a board: your own IDs on `/me`, a typed roster on `/project` | Accepted | privacy, identity, projects |
| [ADR-0055](0055-your-files-for-me-gathered-by-the-kit.md) | Your files for `/me` are gathered by the kit and loaded as one folder | Accepted, amended by ADR-0056 | data, agents, privacy, ux |
| [ADR-0056](0056-one-your-files-card-on-me.md) | One "Your files" card on `/me` names and loads every file | Accepted | ux, data |
| [ADR-0057](0057-ask-only-what-the-kpis-need.md) | `/me` asks what the KPIs need and four questions of context; the 42 questions go | Accepted, amends ADR-0016 | data, ux, privacy |
| [ADR-0058](0058-tips-from-your-own-data.md) | Tips on `/me` come from your own answers and files, and say which one picked them | Accepted, amends ADR-0017 | content, growth, data, ux |
| [ADR-0059](0059-section-switches-go-with-the-42-questions.md) | The section switches go with the 42 questions | Accepted, amends ADR-0015 | configuration, privacy |

## Open, to be decided later
- Self-hosted storage layout: one storage account or several, Circles per department (ADR-0009)
- Automating the usage data split for self-hosted (ADR-0014)
- The ROI realisation share r: no default, and no ROI shows until it is set (decision 119, ADR-0036)
