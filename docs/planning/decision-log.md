# Decision log

Each entry: decision, and why. "Proposed" = Claude's recommendation still waiting for Mohamed.

## Round 1 (2026-12-07)
1. **Value / ROI must be defined in depth.** GitHub usage metrics (NDJSON) and AI Engineering Fluency are the base for every team, whether code lives on GitHub, Azure DevOps or Bitbucket (both come from the editor, not the repo host). Value is shown through several charts that combine data.
2. **Costs:** licence price, premium credits, training hours, practice time. v1: all four typed in. Later: licence prefilled from GitHub's public pricing (overridable), credits from the GitHub export.
3. **Fully personal project, for everyone.** No real company names or data in the repo and docs.
4. **Port the Cowork demo:** keep React, Vite and the UI components; strip the Cowork-only plumbing (SDK, host messaging, App Builder rules).
5. **Three levels:** developer (self-assessment, feedback, tips), team (value and what to invest in), department or company (strategy: what pays off, what to change).
6. **One shared link per team** where everyone uploads individually and results are seen together, to avoid embarrassment and encourage sharing. Inspired by buzzword-bingo.app ("play alone or live with colleagues, no sign-up").
7. **Individual vs team-level view is management's choice.** We don't judge; always put empathy and human adoption next to the numbers.

## Round 2 (2026-12-07)
8. **Value chain is the backbone:** Investment → Adoption → Depth → Output → Outcome. ROI shown as a range with a confidence label (solid: seats and credits; estimated: time saved; measured: only where PR data exists).
9. **Visibility (individual or team-level) is set when the shared link is created and shown on the upload page** before anyone shares.
10. **No backend run by the maintainer.** Nobody's data is ever hosted by us.
11. **MIT licence.**
12. **Board works with the assessment alone.** Each chart says which file unlocks it.
13. **Not called "rooms".**

## Round 3 (2026-12-07)
14. **Name: Circle.** Works for one squad or many squads.
15. **Experience lens** across all five value steps: confidence, frustration, trust in output, wellbeing nudge (local only).
16. **v1: share links for storage. Entra sign-in in v2.** Design the storage and auth layer so it can be extended.
17. **Azure Blob only in v1**, storage layer pluggable so others (S3, SharePoint) can be added.
18. **Two ways to run it:**
    - **Public site (try it):** stateless. Loads files, shows the board, forgets. It can download a team pack that the team uploads again next time for history, comparison and an evolution timeline. Never linked to storage.
    - **Self-hosted (internal):** the only way to link to the company's own storage (share links in v1, Entra identity in v2).
19. **Question bank:** one fixed bank, overridable with one JSON file, versioned so old answers still compare. The bank evolves as AI evolves.

## Round 4 (2026-12-07)
20. **Decision format: one file per decision** in `docs/adr/NNNN-short-name.md`, plus an index `docs/adr/README.md` (one line per ADR: ID, title, status, tags). Agents read the index first and open only the ADRs they need. ADRs are not rewritten; a changed decision gets a new ADR that supersedes the old one. Why: the portal's single decision record is 908 lines, so every check loads all of it.
21. **Reuse portal skills and agents, reviewed before copying.** Now: `decision-check` (adapted to the ADR index) and `system-design`. When coding starts: `report-bug`, `systematic-debugging`, `ui-verify`, agents planner, spec-reviewer, tester, security-reviewer. Not copied: Terraform, SQL, ingestion, upstream skills.
22. **Smallest group:** department and higher views show a group only with 3+ people, "low confidence" flag below 5. **No floor for a team lead viewing their own team.**
23. **History:** reassess every 6 weeks by default (configurable). On the public site the team pack is a file the lead downloads and uploads again; nothing is saved, it lives in the browser only. Self-hosted: dated files in storage.
24. **Department roll-up:** several team packs dropped in (public), or several Circles linked (self-hosted). Storage layout for self-hosted (one account or many) to be discussed later.
25. **Static website only for now**, loading data in the browser. A backend only if a real need shows up.

## Round 5 (2026-12-07)
26. **Splitting usage data per team:** the enterprise admin downloads a slice for the team (Split metrics page, in the browser) and gives it to the lead, who loads it on the public site. Nothing is hosted. Self-hosted automation: decide when we get there.
27. **Sections on/off:** chosen by the Circle's creator, carried in the share link; a JSON file sets defaults when self-hosted.
28. **Tips:** one file in the repo, updated by PRs; a monthly GitHub workflow flags tips older than the latest Copilot changelog entries.
29. **Developer's file:** the developer sees everything before sharing. They can edit only their self-assessment. The AI Fluency export and NDJSON data cannot be modified. They can add **context notes** when they feel the data is inaccurate (for example, working on several laptops).

## Round 6 (2026-12-07)
30. **Several machines:** a developer can attach one Fluency export per machine; the tool adds them together, plus their context note.
31. **Fluency is optional per person:** it can't be edited, but it can be left out entirely (consent yes, edits no).

## Round 7 (2026-12-07): architecture review
32. **Trust model: coaching, not audit.** Files can be edited outside the tool and we can't prove otherwise without a server. Every number is labelled by source; mismatches between Fluency and NDJSON are flagged.
33. **Privacy pack in the repo** for works councils and GDPR: what is collected, where it goes, what is never collected, DPIA starter.
34. **Matching people (kept simple):** handles lowercased automatically; one optional setting for a handle suffix to strip (for example EMU `_suffix`); a short "unmatched files" list where the lead pairs a file with a handle by hand.
35. **Browser keeps nothing but the handle and preferences**; data lives in memory and is gone when the tab closes. A "forget me on this device" button clears the rest. To come back to tips, the developer re-opens their own profile file (tips are inside it). v1: copy tips as a Markdown checklist (pastes into To Do, Planner, Jira, GitHub issues). Direct to-do integrations: v2 or later.
36. **English first**, text ready for translation.
37. **Usage statistics for the tool: GoatCounter (proposed),** public site only: cookieless page views plus feature events (for example "board opened", "Fluency attached"), never handles, file contents or numbers. Named in the privacy pack. Off by default in self-hosted builds (one build setting).
38. **Pilot dropped** from the project. Mohamed handles any pilot separately. No pilot-based definition of done in the repo.
39. **ADR-0027 to 0030 accepted** (file formats and parsers, browser security, metric definitions doc, releases).
40. **Tech stack revisited (accepted):** keep React, TypeScript, Vite, Tailwind/shadcn, Recharts, hash routing, Zustand; remove Cowork packages, unused controls, TanStack Query, xlsx, bun.lock; add zod, Vitest, Playwright + axe-core, typescript-eslint, Dependabot, release-please. Next.js and Primer React rejected. See ADR-0026.
41. **UI/UX skill (proposed): Impeccable** (pbakaus/impeccable, Apache-2.0), installed in the repo with `npx impeccable install` when UI work starts; `/impeccable init` writes PRODUCT.md. Anthropic Design plugin (accessibility-review, ux-copy) as a complement.
42. **Name stays `copilot-value-hub` for now (private).** Other AI tools (Claude, Gemini, others) may come later; then consider a rename such as "AI Value Hub". GitHub keeps redirects after a rename. Until then, keep the data layer source-agnostic: one adapter per data source (GitHub usage export, Fluency), so another tool is a new adapter, not a rewrite.

## Round 8 (2026-12-07): Circle setup (step 2)
43. **Circle setup lives in Settings** ("Your Circle"): name, "What will you see?" (team level or each person) and the coaching note next to it. **Team level is the default.** Team level hides names and single-profile links on the Team board, other people's profiles on Profile & tips, and single scores in Files & data; Files & data still lists names and handles, because the lead manages the files. The text is honest that the profile file itself still holds the answers (PR #12 review).
44. **Invite link, no database.** The link carries only the Circle name and the view (`#/?circle=…&view=team|person`), never data, and nothing is stored. Someone who opens it lands on the Self-assessment and sees "Who sees your answers" first. Data still moves as profile files on the public site, or through the company's Azure Blob container when self-hosted (ADR-0009). A central live database (for example Firebase) was asked about and not chosen: it would mean someone hosts people's data, against ADR-0006; it would need a new ADR that supersedes 0006 and 0009.

## Round 9 (2026-12-07): file schemas and data rules (step 3)
45. **Group floors are the Circle's choice, not the tool's** (ADR-0032, supersedes ADR-0011). "There are unicorns lifting whole teams": a team of one is shown by default. Settings, "Your Circle": smallest group for the own team (default 1) and for views across several teams (default 3), options 1, 2, 3, 5. The own-team choice travels in the invite link and members are told plainly ("If you're the only one in your team, the team average is your own answers"). Team rows show their head count.
46. **"Low confidence"** is a label under 5 people, explained where it appears: one person's week moves the average a lot. It never hides anything.
47. **Step 3 in two PRs.** 3a: zod schemas and tolerant parsers for every file (skipped items reported with a reason), handle matching (lowercase, one suffix setting, manual pairs kept in the team pack), group floors, the CSV formula-guard round-trip. No version bump. 3b: profile file `cvh.profile/2` and team pack `cvh.teampack/2` (Fluency as a list, one per machine; context notes; the Circle name and view in the file; tip ticks), "forget me", the view-switch confirmation, clearing `?circle=` from the address.
48. **Tip ticks** ("Done" and "Skip" on the growth plan) move into the developer's own profile file and are left out of team packs: they are the developer's own to-do list.
49. **Files & data keeps names and handles at team level** (backlog item from step 2, closed): the lead needs them to manage files and pair usage rows by hand.
50. **File formats version 2 (step 3b).** Profile file `cvh.profile/2`: `circle` (name, view, smallest group the member saw), `profile.fluency` is a list (one export per machine, optional `machine` label, up to 5), `profile.notes` (one context note per subject: self-assessment, Fluency, usage; up to 500 characters), `profile.tipMarks`. Team pack `cvh.teampack/2`: profiles in the v2 shape without `tipMarks`, keep `sharedWith` (the Circle each person saw). Version 1 files are still read. Several Fluency files: counts add up, rates weighted by sessions, highest stage per category, the same export twice is refused.
51. **Getting back to tips:** "Open your profile file" on Profile & tips opens the developer's own file, also at team level. Only the developer ticks tips (in profiles filled in or opened on that tab); the lead sees them read-only. Old ticks in `cvh:tip-status` move into the profile the first time it is opened, then the key is removed.
52. **No hidden switch, in code:** changing the view after people shared profiles asks to confirm and says to tell the Circle; a team pack with a different view asks before it changes it ("Keep" leaves the page as is). Files & data shows the view each person saw and flags anyone who shared expecting team level while the page shows each person.
53. **The invite leaves the address** once read (`#/?circle=…` becomes `#/`). "Forget me on this device" (Settings, This device) removes every `cvh:` key and reloads the page, which clears everything in memory.
54. **Settings are remembered in this browser** (Mohamed, 7 Dec, after trying the preview: "it is gone when I refresh"). Circle name, view, floors, sections, leader tools and the handle ending are preferences, not anyone's answers, so ADR-0022 allows them in local storage (`cvh:settings`). Saved after a change, or at once when an invite is opened (so a member who refreshes keeps the Circle text after the address is cleared). "Forget me" removes them. The invite link now also carries the sections the lead switched off (`off=`), as ADR-0015 says.
55. **The Circle carries the lead's team name** (Mohamed, 7 Dec: "I don't see the settings for team lead and his direct reporters"; he chose "A+B": a team name plus a list of reports). Settings › Your Circle › "Your team"; the invite link carries it (`team=`) and prefills the team on the Self-assessment, so a typo doesn't split the team. The floor options now read "Always show it, even if 1 person shared" and "Hide it if fewer than N people shared" (Mohamed found "Show every team" confusing); ADR-0032 itself is unchanged.
56. **Lead and direct reports in the Circle (step 3c, ADR-0033)** (Mohamed: "A+B"). The lead's handle, up to 50 direct reports' handles and "Count my own answers in the team average" (default on). The board says "N of M direct reports shared"; Files & data lists who it's waiting for and flags "Not in your Circle" with "Add to Circle". The list is never in the invite link and not remembered by the browser (it names people); it travels in the team pack. At team level only the count shows on the board; names only in Files & data with a "nudge kindly" note.

## Round 10 (2026-12-07): metric definitions, value charts and ROI (step 4)
57. **Hourly cost is a fifth typed input** (Mohamed: yes), with a currency label (display only, no conversion). Without it, hours saved, training and practice can't become money, so the app shows no ROI. ADR-0004 lists four cost inputs; the hourly cost turns hours into money and is not a cost of its own.
58. **Costs are typed per team on Investment** (Mohamed: yes): paid seats, licence price, price per credit (or a credit total without the usage export), training hours, practice hours, per month. The period is one month (PR #21 review: licence prices are monthly, so every input and the ROI use one month; a usage export covering much more or less than a month is flagged, not converted). No new per-person question. Kept in memory and the team pack only (ADR-0022).
59. **Hours saved bands** (Mohamed: yes, "maybe it can be more hours"): low / expected / high per week: none 0/0/0, under 1 h 0/0.5/1, 1–2 h 1/1.5/2, 2–4 h 2/3/4, 4–8 h 4/6/8, more than 8 h 8/10/12. Someone who picks "More than 8 hours" may type "About how many?" (8 to 40): that becomes the expected value, with ±25% for low and high. A month counts as 4.33 weeks.
60. **ROI rule** (Mohamed: yes): only people who shared are counted, no extrapolation. ROI = (value − cost) ÷ cost for low, expected and high, labelled Estimated. Always shown next to it: break-even hours per person per week, "N of M people report saving more", and idle seat cost when the usage export is loaded. Never one money figure.
61. **Experience lens** (Mohamed: yes): three unscored questions (confidence, trust in output, frustration) so old Experience scores stay comparable; each profile records the question bank version (ADR-0016). Wellbeing is a private nudge on the developer's own profile, never a number.
62. **Step 4 in two PRs** (Mohamed: yes). 4a: `docs/metric-definitions.md`, every "How this is calculated" panel in the doc's wording, reading credits, lines and agent days from the usage export, the radar text alternative and the small step 4 Backlog fixes. 4b: typed costs, question bank v2, the three value chain charts, the Experience lens and ROI. Impeccable init (PRODUCT.md, DESIGN.md) runs with Mohamed before the 4b charts.
63. **PRODUCT.md confirmed** (Impeccable init, Mohamed 7 Dec): the users are developers, leads and engineering managers, and engineering VPs only. Works councils and privacy officers are not users. It is used alone at a desk, shared in a team retro, or in a 1:1 to show one's own progress: a coaching, growth and ROI board. Voice: plain, kind, short, never blaming.
64. **Value chain rules found while building 4b** (in `docs/metric-definitions.md`): people count once, with their latest assessment; with one team every login in the usage export counts toward active seats, with several teams only logins matched to a profile; a change in Fluency stage compares a file with a file or a self-rating with a self-rating, never one with the other; the Experience lens is counted (disagree, neutral, agree), never averaged, and leaves out teams under the floor.
65. **Question bank 2** (ADR-0016): adds "About how many hours a week?" under "More than 8 hours" and the unscored confidence, trust and frustration statements. Scores are unchanged, so version 1 and 2 profiles compare directly; each new profile records `bank: 2`.

## Round 11 (2026-12-07): how PRs are reviewed and tested
66. **The reviewer posts every run** (Mohamed: "PR reviewer agent should post findings every time it runs in the PR"). Each `pr-reviewer` run adds a new PR comment, "PR review, round N", instead of one final report at the end; it never edits an earlier one. Posting that comment is its only write. The author then replies on the PR with what it fixed and what it didn't, and why. ADR-0031 (still Proposed) updated.
67. **PRs ship test data** (Mohamed: "the PR coming with test data to check the added/changed features", in the build instructions rather than the reviewer). A PR that changes something a person can see or try adds synthetic files in `test-data/<feature>/` with a README (steps and what to expect) and fills "How to test" in the new PR template; otherwise it says "No test data" with a reason. The reviewer only flags a missing set as Should fix. Every handover prompt carries both rules.
68. **Neutral wording for the no-real-data rule** (Mohamed, 7 Dec: the repo never held any company's names or data, and the old wording made it sound as if the project used a company's resources). The rule now reads "no real company names or real people's data". ADR-0025 is reworded in place by the owner's choice; the decision itself is unchanged.
