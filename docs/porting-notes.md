# Porting notes (from the Copilot Cowork demo)

Done in the first commit:
- Removed Cowork SDK, host messaging, App Builder rules, dev-server plugins and the large generated ESLint config.
- Removed unused UI components and packages (about 45 runtime packages down to 11).
- Replaced `xlsx` with `src/lib/csv.ts` (CSV only; Excel files must be saved as CSV). Exports escape formula cells.
- Board data now lives in memory only (ADR-0022). Handle, "guide seen" and tip status still use localStorage under `cvh:` keys.
- Hash routing; relative build base; Content Security Policy in `index.html`.
- Sample data uses fictional departments and people.

Done in step 1 (Dec 2026): Vitest unit tests for CSV, file parsing and scoring; Playwright + axe-core smoke test of every tab, in CI. It found and fixed two unlabelled text answers, a focusable chart inside `aria-hidden`, and a missing favicon.

Done in step 2 (Dec 2026): "room" wording renamed to Circle in UI, code (`circleName`, older `boardName` still read) and docs. Settings has "Your Circle": name, the open choice between team level (default) and each person, the coaching note (ADR-0019) and an invite link that carries only the name and the choice in the URL hash. The Self-assessment says who sees the answers before anyone fills it in. Team level hides names and profile links on the Team board, other people's profiles on Profile & tips, and single scores and profile links in Files & data (names and handles stay there so the lead can manage files). The text says plainly that the profile file itself still holds the answers. Fixed the tab bar overlapping the Circle name on narrow screens.

Done in step 3a (Dec 2026): zod schemas for every file in `src/data/schemas.ts` (profile, team pack, usage NDJSON line and summary, Fluency CLI export and stored summary, CSV rows via the profile schema). Parsers drop unknown fields, cap long text, refuse non-https tip links, and report what they skipped and why. Usage NDJSON is streamed in a web worker. CSV reads back the formula guard. Handles match lowercase, with one optional suffix to strip and manual pairs kept in the team pack (ADR-0021). Group floors became a Circle setting (ADR-0032).

Done in step 3b (Dec 2026): profile file and team pack version 2 (decision 50). Tip ticks live in the profile file; the old `cvh:tip-status` key is moved into the profile and removed. "Open your profile file" on Profile & tips, a "What your profile file holds" preview with context notes before download, several Fluency files per person, "Forget me on this device", confirmations before a view switch, and the invite taken out of the address. The browser now keeps only `cvh:handle`, `cvh:leader-check-seen` and `cvh:settings` (decision 54). The invite link carries switched-off sections (ADR-0015).

Done in step 4a (Dec 2026): `docs/metric-definitions.md` defines every number the app shows (inputs, formula, source, confidence) and the agreed value chain, Experience lens and ROI rules. Every "How this is calculated" panel takes its sentences from `src/data/definitions.ts`, and a unit test checks each one is in the doc word for word (ADR-0029). The usage export reader now keeps credits, lines added and suggested, agent days, CLI, cloud agent and code review use, and distinct skills, MCP servers and custom agents; a missing field is left out, never read as 0. Active days now count CLI, Copilot app and cloud agent days too. The radar chart has a hidden table as its text alternative.

Done in step 4b (Dec 2026): Investment has a "Value chain" section: costs typed per team for one month (with hourly cost and a currency label, kept in memory and the team pack only), paid vs active seats, training hours vs change in Fluency stage, AI credits vs lines added and ROI as a range labelled Estimated, with cost, break-even hours and idle seat cost beside it. Each chart says what unlocks it, has a hidden table as its text alternative, and has the Experience lens (counted answers) beside it; the ROI card also shows people's own wins and frustrations under the same floors. Question bank 2 adds "About how many?" above 8 hours and three unscored lens statements. PRODUCT.md written with Impeccable init.

Still to do (each against its ADR):
- Release-please (ADR-0030), GoatCounter on the public build (ADR-0024).
- Code-split the 970 kB bundle.
