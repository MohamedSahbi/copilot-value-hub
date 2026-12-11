# Where am I with AI?: your phase and goal (`/me`, step B1b)

**What it checks:** your phase per tool from your usage export, beside how GitHub classifies you (your own page only, D-09), the change from the 28 days before, your own AI credits, a private phase goal kept in your profile file, and the learning habit. All data is synthetic: invented handles and team (ADR-0025).

| File | What it is |
| --- | --- |
| `usage-kite-october-november.ndjson` | GitHub usage rows for `rowan-kite` (6 days of completions to 2 Nov 2026, then completions, agent edits on 3 days and the cloud agent on 2 days to 30 Nov) and for `otter-sample`, someone else |
| `../me-quick-pass/profile-dev-kite-two-results.json` | Rowan's profile file (handle `rowan-kite`) |

Run `npm run dev` and open the app in a private window.

## 1. Your phase

1. Open `#/me`, choose **Open your profile file** in **Your files**, pick `profile-dev-kite-two-results.json` and answer **Yes, it's mine**.
2. The **GitHub Copilot usage export** row in **Your files** reads "Not loaded". Choose **Add one** there and pick `usage-kite-october-november.ndjson`: it loads on this page, with "Loaded usage from …", and **Your phase** appears.
3. **Your phase**, GitHub Copilot: **3 Delegate**, "28 days to 30 Nov 2026, active on 10 days", change "Up from 1 Assist in the 28 days before", **How GitHub classifies you**: "Phase 1 · Code-first (GitHub phases, May 2026)", and an amber note that GitHub's label and our phase differ. **AI credits used**: 45, "not money". `otter-sample`'s rows are not counted.
4. Without a profile of yours, this file holds two people, so `/me` doesn't ask for a handle: **Your phase** says it uses only the handle or email in your own profile (so nobody can look up someone else's phase here). A typed handle works only with a file of one person's rows, for example a slice from Split metrics.

## 2. Your phase goal

1. Under **Your phase goal**, only phases above 3 are offered: pick **4 Orchestrate** and **Set goal**.
2. It reads "Goal: 4 Orchestrate by …" (28 days from today), "Your latest phase is 3 Delegate", and one thing to try. **Clear goal** removes it.
3. Set it again, then **Download profile file**: the dialog lists **Phase goal** ("4 Orchestrate, set on …"), and the file has `phaseGoal`. Untick **Keep my results and phase goal** for a copy you send: that copy has neither. Load the first file in Files & data and **Save team pack**: the pack has no `phaseGoal`.

## 3. The demo

1. In a private window open `#/me` and choose **Try the demo**.
2. **Your phase**: 2 Pair, up from 1 Assist, Phase 1 · Code-first, 66 credits. **Your phase goal**: 3 Delegate, with a tip. **A habit that keeps you learning** shows below.

## Your phase on its own, then by tool, then GitHub's label (Mohamed, 10 Dec, decision 200)

1. Open `#/me`, open `../me-quick-pass/profile-dev-kite-two-results.json` with **Open your profile file** in **Your files** (**Yes, it's mine**), then **Add one** in the usage row and pick `usage-kite-october-november.ndjson`.
2. **Your phase** opens with **3 Delegate (phase 3 of 4)** and a 0 to 4 bar with **3 Delegate** in bold, "Next: 4 Orchestrate.", and "28 days to 30 Nov 2026 · up from 1 Assist the 28 days before · your highest phase in any tool".
3. **By tool**: GitHub Copilot with a small bar (hover a step to see its name) and "3 Delegate · active on 10 days"; Claude Code says "Not counted yet".
4. **GitHub's own label**: "Phase 1 · Code-first", GitHub's own scale for your latest day, and the 45 AI credits. No amber "differ" note: the two measure different things.
