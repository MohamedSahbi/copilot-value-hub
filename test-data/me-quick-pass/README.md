# Where am I with AI? (`/me`, step B1, first PR)

**What it checks:** the developer board: six quick questions give a first result on two axes (agentic fluency, engineering fundamentals) and one of four results; "Sharpen this result" asks the other eight; the change since the result before; one or two tips; keeping the result in your own profile file. Private to you: team packs leave the results out. All data is synthetic: an invented developer and team (ADR-0025).

| File | What it is |
| --- | --- |
| `profile-dev-kite-two-results.json` | A profile file from team Kite with two results: 2 Oct 2026 (six quick questions) and 30 Nov 2026 (all 14) |

Run `npm run dev` and open the app in a private window (or choose "Forget me on this device" first).

## 1. Six quick questions

1. On the question page pick **Where am I with AI?** (`#/me`). You see **Six quick questions** with **Answer six questions** (green) and **Try the demo** next to it.
2. Choose **Answer six questions** and pick **Daily** or **Always true** for all six, then **See my result**.
3. Focus moves to **Your result**: **Lead and orchestrate**, "Agentic fluency: 100 of 100 · Strategist stage · high (50 or more)", "Engineering fundamentals: 100 of 100 · strong (60 or more)", the badges **Estimated: your own view** and **First result: 6 of 14 questions**, and the four results on a grid with **You are here**.
4. Skip an answer and choose **See my result**: "Pick one answer." shows under it and focus goes to it.
5. **What to try next** shows two tips for that result. **Change since last time** says it is your first result.

## 2. Answer the other 8 questions

1. Choose **Answer the other 8 questions**: eight more questions. Answer them all with **Never** or **Rarely true** and choose **Update my result**.
2. The result now counts 14 questions (no "First result" badge) and reads **Grow step by step** (fluency 38, fundamentals 50). The **Sharpen** button is gone; **Answer again** stays.

## 3. Change since last time, from a profile file

1. Reload. On `#/me` choose **Open your profile file** and pick `profile-dev-kite-two-results.json`. Answer **Yes, it's mine** if asked.
2. **Your result**: **Go agentic**, from 30 Nov 2026, fluency 38 (Explorer, early), fundamentals 71 (strong).
3. **Change since last time**: since 2 Oct 2026 (59 days earlier), Agentic fluency 8 to 38, up 30; Engineering fundamentals 67 to 71, up 4; Result: Go agentic (the same). A note says one of the two used only the six quick questions.
4. One result a month: before 28 Dec 2026 there is no **Answer again** (and no **Sharpen**, since all 14 are answered); the card says "you can answer again from 28 Dec 2026". On the same day as your latest result, **Answer again** replaces it.

## 4. Keep your result

1. In a private window answer the six questions. Under **Keep your result** type a team (for example "Kite") and choose **Make my profile file**, then **Download profile file**.
2. The dialog lists **Where am I with AI?: 1 result with your answers, kept in this file for your next visit**, with a tick to leave them out of a copy you send. **Download** saves a profile file with a `checks` list; untick first and the file has none.
3. Load that file in **Files and data** (Open every view › Files & data), then **Save team pack**: the team pack has no `checks`.

## 5. A lead never gets a member's results

1. In a private window open `#/?circle=Kite&view=person` (a Circle where the lead sees each person), load `profile-dev-kite-two-results.json` in **Files & data**, then open **Profile & tips** and **Download profile file**.
2. The dialog has no "Where am I with AI?" line, and the downloaded file has no `checks`.

## 6. The demo

1. In a private window open `#/me` and choose **Try the demo**.
2. You see the demo bar with **Leave the demo**, and only the invented developer's result (never mixed with yours): **Strengthen foundations** (28 Nov 2026), and the change since 31 Oct 2026 from **Grow step by step**. No **Sharpen** or **Answer again** buttons while the demo is on.
3. **Leave the demo**: back to **Six quick questions**.
