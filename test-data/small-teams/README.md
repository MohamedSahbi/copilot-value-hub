# Small teams

**What it checks:** "Hide teams with fewer than N people" (ADR-0044, step A9). N is 5 by default and can be lowered to 1, 2 or 3 in Settings › Your Circle. Teams under N are combined into one "Small teams combined" row; if that row is still under N, the next smallest team joins it. Totals count everyone. A whole Circle under N shows only the empty state. All files are synthetic: invented names, handles and teams (ADR-0025).

Run `npm run dev` and open the app in a private window (or choose "Forget me on this device" first), so Settings start at 5. Reload between the steps below.

| File | What it is |
| --- | --- |
| `department-12-9-3-2.json` | Team pack, department Payments: Ledger 12, Checkout 9, Refunds 3, Fraud Rules 2 |
| `department-12-9-3.json` | Team pack, department Logistics: Routing 12, Depots 9, Labels 3 |
| `circle-two-teams-of-two.json` | Team pack, a Circle of two teams of 2 (Pixel, Vector) |
| `profile-disputes-1-shared-at-5.json`, `profile-disputes-2-shared-at-5.json` | Two profile files from team Disputes, shared when the Circle hid teams with fewer than 5 people |

## 1. Two small teams combined

1. On the landing page, **Choose files** › `department-12-9-3-2.json`, then open **Team board**.
2. Under the filters: "2 teams under 5 people are combined. Change in Settings."
3. **Score by team** has 3 rows: Ledger (12 people), Checkout (9) and **Small teams combined (2 teams, 5 people)**, with "Fraud Rules, Refunds" under it.
4. The header says "26 of 26 responses": the total counts everyone.
5. The **Team** filter offers Ledger and Checkout only.
6. **Voices**: the comments from Refunds and Fraud Rules are signed "Small teams combined", with no team or role.
7. **Investment**: one dot and one table row named "Small teams combined".

## 2. The next smallest team joins

1. Load `department-12-9-3.json`, then open **Team board**.
2. "1 team under 5 people is combined with the next smallest team. Change in Settings."
3. Two rows: Routing (12) and **Small teams combined (2 teams, 12 people)**, with "Depots, Labels" under it. Labels has no row of its own, so it can't be worked out from the total.

## 3. A whole Circle under 5

1. Load `circle-two-teams-of-two.json`, then open **Team board**.
2. Only "Fewer than 5 people have shared so far" shows: no filters' total, no score, no rows.

## 4. Lowering the number

1. Load `department-12-9-3-2.json`. Open **Settings** › Your Circle.
2. The setting reads **Hide teams with fewer than 5 people**. Open **How it works**: seven short points on what the setting does.
3. Pick **3 people**. The label becomes "Hide teams with fewer than 3 people" and the invite link ends in `min=3`.
4. **Team board**: "1 team under 3 people is combined with the next smallest team. Change in Settings." Fraud Rules (2) is under 3, so Refunds (3) joins it: "Small teams combined (2 teams, 5 people)".
5. Pick **1 (show every team, even a team of 1)**: every team has its own row and the line under the filters is gone.

## 5. Someone shared at 5

1. Load `department-12-9-3-2.json`. In **Settings**, type the Circle name **Payments** and set the number to **3**. Then load both `profile-disputes-*-shared-at-5.json` files in **Files & data**.
2. **Settings** shows: "2 people shared when it was higher (up to 5), so 5 still applies while their answers are loaded. Ask them to share again to use 3."
3. **Team board** combines teams under 5 again (Disputes 2, Fraud Rules 2, Refunds 3).

## 6. The demo

1. **Try the demo**. Customer Portal, Fleet Insights and Cloud Automation (5 people each) have their own rows; Tools Connectivity (3) and Data Platform (2) are in "Small teams combined (2 teams, 5 people)".

## 7. A Circle from the files you load

1. Open the app in a fresh private window. On the landing page, **Choose files** › both `profile-disputes-*-shared-at-5.json`.
2. A question asks: Use the Circle "Payments"? "These profiles were shared with "Payments": team level, teams with fewer than 5 people hidden. This page has no Circle yet."
3. **Use Payments**: Settings › Your Circle shows the name Payments, team level and "Hide teams with fewer than 5 people". **Not now** leaves Settings as they were.
4. With a Circle name already typed in Settings, loading the same files asks nothing and changes nothing.
