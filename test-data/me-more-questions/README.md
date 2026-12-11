# Where am I with AI?: one page, and the four more questions (`/me`, B5a)

**What it checks:** `/me` is one page for developers (layout A, decision 217). It asks the four answers the KPIs need beyond the 14 questions (EXP-01 to EXP-04) and four about your situation (question bank 3, decision 218), shows your AI Fluency file, and no longer links to the old Self-assessment or Profile & tips. All data is synthetic: invented handles and team (ADR-0025).

Files: `../numbers-and-privacy/fluency-work-laptop.json` (an AI Fluency file) and `../me-quick-pass/profile-dev-kite-two-results.json` (Rowan's profile file, handle `rowan-kite`).

Run `npm run dev` and open the app in a private window.

## 1. The demo

1. Open `#/me` and choose **Try the demo**.
2. **Your AI Fluency file** shows the invented developer's stages (Prompt engineering … Workflow integration) and two coaching tips (F9: no one-line card).
3. **More questions: your time and how it feels** lists four answers (2–4 hours saved, Agree, 1–2 hours managing AI output, under 1 hour to learn), then **Your situation**: a normal month, what would help, a win and a frustration in quotes. There is no button: the demo's answers can't be changed. The foot links **Time saved**, **Safe to experiment**, **AI management time** and **Protected learning time** on Reference.
4. **Your phase** says "(on a scale of 0 to 4)" and GitHub's label reads **Code-first**, without "Phase 1" (F20).

## 2. Your own answers

1. Leave the demo. Choose **Answer six questions**; the sixth reads "My AI-assisted PRs pass review without major rework." (F4). Answer and choose **See my result**.
2. The result says "Add your AI Fluency file in Your files …". In **Your files**, add `fluency-work-laptop.json`: the line goes and **Your AI Fluency file** appears.
3. In **More questions**, choose **Answer 8 more questions**. Pick **More than 8 hours**, type `12`, and answer the other three. Under **Your situation**, pick a month and one thing that would help, write a win, leave the frustration empty, and **Save my answers**. The card lists your answers, "More than 8 hours (about 12 hours)" first, your win in quotes, and no frustration row.
4. Under **Keep your result**, type a team and **Make my profile file**, then **Download profile file**: **Answers** reads 8. The file's `answers` hold `d1`, `d1x`, `exp2`, `exp3`, `exp4`, `c2`, `needs`, `win`, and `bank` is 3.
5. Open **Value** from the menu and come back to **Me**: the result and the answers are still there, with **Change my answers**.

## 3. An older profile

1. In a new private window, open `#/me` and open `profile-dev-kite-two-results.json` in **Your files** (**Yes, it's mine**).
2. Its results show as before. **More questions** shows "Answer 8 more questions": the file has no answers to them yet.
