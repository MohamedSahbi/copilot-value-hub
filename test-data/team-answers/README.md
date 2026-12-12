# How people find it, on /team (step B5b)

**What it checks:** `/team` counts the team's "More questions" answers (EXP-01 to EXP-04) and the team's situation and words under it, each part only once 5 people in the team answered, and never with a name or role (ADR-0057). All data is synthetic: invented people and teams (ADR-0025).

| File | What it is |
| --- | --- |
| `team-pack-lakeside-more-questions.json` | Two teams. Kestrel: 6 people, 5 answered More questions, one only said their month was typical. Wren: 5 people, 3 answered |

Run `npm run dev` and open the app in a private window (or choose "Forget me on this device" first).

1. Open **Team**, choose **Load files**, and load `team-pack-lakeside-more-questions.json`. Open **Team** again.
2. Team **Kestrel**. The card **How people find it** reads: Time saved 2–4 hours a week (4 of 5 say they save 1 hour or more), Safe to experiment 3 of 5, Time fixing AI output 2 of 5, Time set aside to learn Under 1 hour a week (2 of 5 have no time set aside).
3. Under the numbers, **Their situation** reads "2 of 5 had a light month", **What would help most**: Protected time to practise 3 of 5, Agent mode / CLI / coding agent workshop 2 of 5, Writing instructions and skills 1 of 5. **In their words** shows four quotes, then **Show all 5**. The card ends with the four definitions in Reference. No name, handle or role anywhere.
4. Pick team **Wren**: "Not enough answers yet … (3 so far)". No situation or words, and Wren's quote ("Chat explained an old module to me.") does not show.
5. With the demo (**Try the demo** on `/team`), Customer Portal shows the card from the demo's invented answers.
