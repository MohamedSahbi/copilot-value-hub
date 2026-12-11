# Your tips on Where am I with AI? (`/me`, B5a PR 2)

**What it checks:** one **Your tips** card on `/me`, in place of the result's "What to try next" and the old growth plan. Tips read only the 14 answers, **More questions** and your files (usage export, AI Fluency file); each row says which one picked it, and **How to try it** opens the steps in a dialog. "Done" and "Not for me" are kept in your profile file. The old **Self-assessment** and **Profile & tips** tabs are gone from `/explore`, and invite links open `/me`. All data is synthetic: an invented handle and team (ADR-0025).

Files: `profile-dev-wren-tips.json` (Wren's profile file, handle `wren-heron`, one result, the More questions answers, "Refresh your repo's Copilot instructions" ticked as done) and `usage-wren-november.ndjson` (Wren's usage: agent edits on 5 days, no cloud agent, no Copilot code review, no CLI).

Run `npm run dev` and open the app in a private window.

## 1. Your profile file alone

1. Open `#/me`. In **Your files**, choose **Open your profile file** and pick `profile-dev-wren-tips.json` (**Yes, it's mine**).
2. The result reads **Grow step by step**. Beside the learning habit, **Your tips (3 of 10)** lists the three that suit that result:
   - **Give Copilot the right context before you ask**, tagged **Your answer**: "When the output is wrong, I…": Weekly. ("Weekly" counts here because the tip suits your result.)
   - **Keep each PR small enough to review in 30 minutes**, tagged **Your answer**: "My PRs are small enough for…": Sometimes true.
   - **Write the test first, so it catches a wrong answer**, tagged **Your answer**.
   - Below them, **Refresh your repo's Copilot instructions** ticked and struck through, "Done: untick to bring it back."
3. **Show 7 more tips** adds **Book a fixed practice slot** first (**More questions**: "Time to learn and practise: under 1 hour a week."), then **Use Copilot code review as the first pass** (from your answer "Monthly"), **Review one AI-assisted PR together with a colleague** (More questions: 4–8 hours a week reviewing AI output), **Write down your model-per-task rule** and **Install the AI Engineering Fluency extension** ("No AI Fluency file loaded yet."), among others.
4. Choose **How to try it · 30 min** on the first tip: a dialog shows the steps, "You'll know it worked when", a GitHub Docs link, **Not for me** and **Done**. Choose **Done**: the dialog closes and the tip moves to the done rows. Untick it: it comes back.
5. Choose **Not for me** on another tip's dialog: the footer says "1 not for you: show"; **Bring back** returns it.
6. **Download profile file**: its `tipMarks` hold your ticks.

## 2. With your usage export

1. In **Your files**, add `usage-wren-november.ndjson`.
2. **Use Copilot code review as the first pass** now says **Usage export**: "No Copilot code review in your last 10 days of use." The usage export wins over your answer.
3. New tips from the usage export: **Delegate a small issue to the cloud agent** ("Agent mode on 5 days, the cloud agent on none, last 28 days.") and **Use Copilot CLI or the Copilot app for one terminal task**.

## 3. The demo, and the old tabs

1. In a new private window, open `#/me` and choose **Try the demo**. **Your tips** shows the invented developer's tips with no tick boxes and "The demo's ticks can't be changed."; **How to try it** opens the dialog with **Close** only.
2. Open `#/explore`: the tabs are Team board, Investment, Split metrics, Settings and Files & data. No Self-assessment, no Profile & tips.
3. On **Settings**, set up a Circle and copy the invite link. Open it in a new private window: it opens **Where am I with AI?**, and **Keep your result** says **Who sees your answers** once you have a result.
