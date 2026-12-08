# First visit and Reference

**What it checks:** step B0 (ADR-0036, ADR-0037). The first visit opens on "Start with your question" and opens a board for the answer; today's views moved to **Open every view**; a Reference page lists the 28 KPIs. Also the Circle question from loaded files: it fills "Your team" when every file agrees, names files shared with another Circle, and "Not now" holds for the tab. All files are synthetic: invented names, handles and teams (ADR-0025).

Run `npm run dev` and open the app in a private window (or choose "Forget me on this device" first).

| File | What it is |
| --- | --- |
| `profile-runbooks-shared-with-ops.json` | A profile file from team Runbooks, shared with the Circle "Ops" |
| `../small-teams/profile-disputes-1-shared-at-5.json`, `../small-teams/profile-disputes-2-shared-at-5.json` | Two profile files from team Disputes, shared with the Circle "Payments" |

## 1. The question

1. Open the app. You see **Start with your question** with four answers: Where am I with AI?, How is my team doing?, Is AI paying off?, How is AI helping my project?
2. Pick **How is my team doing?**. The board opens at `#/team`, says it is being built, lists what it will show, and links each number to Reference.
3. With nothing loaded, the board offers **Try the demo** (opens today's Team board with invented teams) and **Load your own files** (opens Files & data), never an empty tab. Every board has **Try the demo**: on **Where am I with AI?** it opens the sample profile, on **Is AI paying off?** Investment. Once anything is loaded (the demo or your own files), the button reads **Open the Team board** and **Try the demo** is no longer offered, so invented people never mix into your own numbers. **Copilot Value Hub** in the header brings you back to the question. Anything you loaded is still there.
4. Keyboard: after each pick, focus is on the new page's heading.

## 2. Try the demo

1. In a private window, on the question page, choose **Try the demo**.
2. Today's views open with the demo, and the guide **Before you read this board** opens with focus inside it.

## 3. Reference

1. On the question page, choose **How each number is calculated** (or open `#/reference`).
2. You see 28 numbers in six sections (Investment, Adoption, Depth, Output, Outcome, Experience), each with its formula, window, minimum, label, pair and evidence, then break-even and ROI, then the references with links.
3. From a board, a number such as **OUT-01** opens Reference at that entry, with a green border.
4. In an entry, a number under **Paired with** jumps to that number.

## 4. The Circle question

1. In a private window, **Open every view**, then load the two Disputes files from `test-data/small-teams/` and `profile-runbooks-shared-with-ops.json` together.
2. The question reads: Use the Circle "Payments"? … Your team: "Disputes". 1 file was shared with "Ops".
3. Choose **Not now**, then load `profile-runbooks-shared-with-ops.json` again: the question does not come back in this tab.
4. Reload, load the two Disputes files and choose **Use Payments**. Settings › Your Circle shows Circle name "Payments" and Your team "Disputes".
5. In Settings, set **Hide teams with fewer than 5 people** to 1: the label reads **Show every team**.
