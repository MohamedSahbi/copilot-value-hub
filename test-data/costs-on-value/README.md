# Costs on /value, with a team picker (step B5b PR 2)

**What it checks:** the costs a lead types per team moved from Investment on `/explore` to `/value`, under the cost card. A "Team" picker on `/value` shows all teams or one; the cost card and the form follow it. `/team` links there with its team picked when "Costs per team" is on. The Team board and Investment tabs are gone. No new files: the built-in demo and `test-data/export-period-and-costs/` are enough. All data is synthetic (ADR-0025).

Run `npm run dev` and open the app in a private window (or choose "Forget me on this device" first).

1. Open **Team** and choose **Try the demo**. `/explore` now has three tabs only: Split metrics, Settings, Files & data.
2. Open **Settings** (link at the bottom of the board) and turn on **Costs per team**. Go back to **Team**: a card **This team's costs** has the button "Type Customer Portal's costs and see its return".
3. Press it. `/value` opens with **Team: Customer Portal**. The cost card's title ends "· Customer Portal", and under it **Costs for Customer Portal, this month** shows that team's boxes (6 paid seats, EUR) and "Counted in the cost and the return." No other team's costs show, and no cost per team anywhere.
4. Pick **All teams**: the form is titled **Costs per team, this month** and lists every team at or above the Circle's smallest team size as one folded line each, with its people and its status in words, under "3 of 3 teams counted. Open a team to type its costs." Open a line to see and type that team's boxes.
5. Clear the **Currency label**: the cost band buttons turn off and say a label is needed first.
6. In Files & data, load `test-data/export-period-and-costs/usage-90-days.ndjson`, then open **Value**: an amber note above the costs says the export covers 90 days, much more than a month.
7. On `/team`, the note on combined small teams ends "Change in Settings", with Settings as a link.
