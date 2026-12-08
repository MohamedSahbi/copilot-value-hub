# What's new, Coming next and Send feedback

**What it checks:** the What's new page (release history, Coming next, Send feedback) and the footer links (decision 100, PR for step A7).

No files to load: the page reads `CHANGELOG.md` from the build and the list in `src/data/roadmap.ts`. The demo's invented data is enough to check that the app's tab keeps what is loaded.

## Steps

1. Open the app and click **Try the demo**.
2. In the footer, click **What's new**. It opens in a new tab; the first tab still shows the Demo bar.
3. On What's new, read **Release history**: one card per version, newest first, with the date, "You are here" on the running version, and Added / Fixed (later also Improved, Changed, Removed). Each change links its PR number (`#28`) on GitHub.
4. Read **Coming next**: Being built, Next and Later, each with a short title and one sentence.
5. Click **Send feedback on GitHub** (or **Send feedback** in the footer). GitHub's "Feedback" form opens in a new tab with the version filled in and a note that issues are public. You don't have to submit it.
6. Phone check: open `#/whats-new` at phone width (or on your phone). Nothing scrolls sideways.

## What you should see

- On What's new, the footer shows "What's new" as plain text (you are there), not a link.
- No HTML or markdown marks in the change texts (no `**`, no `[...]()`), only plain words.
- The feedback address holds only `template=feedback.yml`, `labels=feedback` and `version=…`, nothing from the page.
- On the public site, GoatCounter counts `/whats-new` and `feedback-opened`, nothing else.
