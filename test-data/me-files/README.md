# Where am I with AI?: your files and tips (`/me`)

**What it checks:** your usage export and your AI Fluency file load right on `/me` (decision 177), and the tips sit right under your result (decision 178). All data is synthetic: invented handles and team (ADR-0025).

| File | What it is |
| --- | --- |
| `../me-phase/usage-kite-october-november.ndjson` | GitHub usage rows for `rowan-kite` and `otter-sample` |
| `../numbers-and-privacy/fluency-work-laptop.json`, `fluency-home-laptop.json` | Two AI Fluency files, one per machine |
| `../me-quick-pass/profile-dev-kite-two-results.json` | Rowan's profile file (handle `rowan-kite`) |

Run `npm run dev` and open the app in a private window.

## 1. Tips right after the result

1. Open `#/me`. Before any question, **Your phase** and **Your AI Fluency file** already show, each with its own load button.
2. Choose **Answer six questions**, answer, and **See my result**.
3. Right under **Your result** comes **What to try next** with two tips, then **Change since last time**.

## 2. Your AI Fluency file

1. In **Your AI Fluency file**, the command to make the file shows. Choose **Load your AI Fluency file** and pick `fluency-work-laptop.json`.
2. The card shows "Overall: …", a stage bar per category, and **Coaching tips from the extension** with links. The file is listed with **Remove**.
3. Pick the same file again: "already loaded". Choose **Add a file from another machine** and pick `fluency-home-laptop.json`: the stages combine (highest per category).
4. Under **Keep your result**, type a team and **Make my profile file**, then **Download profile file**: the dialog lists **AI Fluency** with your files, and the file has `fluency`.
5. In Settings, switch AI fluency off for the Circle: the card is gone from `/me`.

## 3. Your usage export

1. Open `#/me` in a new private window, choose **Open your profile file** and pick `profile-dev-kite-two-results.json` (**Yes, it's mine**).
2. In **Your phase**, choose **Load your usage export** and pick `usage-kite-october-november.ndjson`. "Loaded usage from …" shows and **Your phase** reads **3 Delegate**; `otter-sample`'s rows are not counted.
3. **Open every view** › Files & data lists the file under "Files loaded in this tab".

## 4. From /me to the other pages and back

1. On `#/me`, answer the six questions, load `fluency-work-laptop.json`, type a name and team and **Make my profile file**.
2. Under **Keep your result**, choose **Full self-assessment**: name, team and the Fluency file are already filled in, and so are the Fluency stages.
3. In the menu at the top, choose **Me**: your result is still there.
4. Choose **Profile & tips**: your own profile opens. **Me** in the menu brings you back again.

## 5. The page layout (decision 181)

1. Open `#/me` and answer the six questions. **Your result** is the one card with a grey fill: the result name and both scores in large type, each with its level in words, and the 2×2 grid. Below the scores: "This is your first result…" (no empty "Change since last time" card).
2. Next, **What to try next** shows two tiles, with **A habit that keeps you learning** beside it on a wide screen. Then **Your phase goal**.
3. **Add your data** holds the cards still waiting for a file, side by side. Load the AI Fluency file: its card moves up among the answers.
4. **Your phase** lists each file loaded there with its own **Remove**, as in **Your AI Fluency file**; the button reads **Load another usage export**. Load `../agent-edits/usage-agent-mode-and-edits.ndjson` too, then remove it: only that file goes, Rowan's file stays. Usage loaded in Files and data is removed there; **Your phase** says so.
