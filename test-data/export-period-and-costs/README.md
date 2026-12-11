# Export period, cleared costs and currency labels

**What it checks (step A4):** the value chain flags a usage export that covers much more or less than a month; a team whose costs you cleared is not filled again by an older team pack; the warning for three or more currency labels shows after the load and points to the right place; the demo's currency label and costs never pass for yours. All files are synthetic: invented handles and teams (ADR-0025). Run `npm run dev` and open the app in a private window.

| File | What it is |
| --- | --- |
| `usage-90-days.ndjson` | A usage export for two sample handles (`dev-tomas-sample`, `dev-lucie-sample`) from 1 September to 29 November 2026: 90 days |
| `team-pack-october-costs.json` | A costs-only team pack made on 31 October 2026, with 9 paid seats for Team Heron |
| `team-pack-heron-cleared.json` | A costs-only team pack made on 6 December 2026 that clears Team Heron's costs |
| `team-pack-costs-only-gbp.json` | A costs-only team pack in GBP for Data Platform: the third currency label |

## 1. An export much longer than a month

1. **Try the demo**, then **Files & data** › **Load files** › `usage-90-days.ndjson`.
2. **Investment**: under "Value chain" an amber note says the export covers 90 days (2026-09-01 to 2026-11-29), much more than a month, and that costs are not converted.
3. Load `../landing-and-demo/usage-team-heron.ndjson` instead on a fresh page with the three Team Heron profiles: it covers 2 days, and the note says "much less than a month". A 28-day export shows no note.

## 2. A cleared team stays cleared

1. Fresh page: load the three `../landing-and-demo/profile-*.json` files.
2. **Investment** › "Costs per team, this month": type 3 in Team Heron's **Paid seats**, leave the box, then empty it and leave it again.
3. **Files & data** › load `team-pack-october-costs.json`. The message says the newer costs on this page were kept for Team Heron, and on **Investment** its paid seats box stays empty.
4. Before this change, the October pack filled the box with 9.
5. Type 4 in Team Heron's **Paid seats** again, then load `team-pack-heron-cleared.json` (a pack holding only a clear, newer than October). If you typed 4 after 6 December, it stays (yours is newer). On a fresh page with the profiles and October's pack loaded first, it empties the box and the message says "cleared costs for Team Heron".

## 3. Three currency labels

1. **Try the demo**, then **Files & data** › load `../numbers-and-privacy/team-pack-costs-only-eur.json`.
2. Load `../numbers-and-privacy/team-pack-costs-only-usd.json` and `team-pack-costs-only-gbp.json` together.
3. After "Loaded costs for …", a warning says "Costs in EUR, USD and GBP. This page keeps EUR." and points to "Costs per team, this month" on Investment.
4. Switch **Costs per team** off in Settings and repeat on a fresh page: the warning says the costs are switched off and to switch them on in Settings to see or change the label.

## 4. The demo's label and costs

1. Fresh page: **Try the demo**. On **Investment** the label is EUR, set by the demo. **Files & data** › load the three Team Heron profiles, then **Leave the demo**: on **Investment** the label is empty again.
2. Fresh page: **Try the demo**, load the three Team Heron profiles, and on **Investment** type `EUR` over the label yourself (delete it and type it again). **Leave the demo**: the label stays EUR, because you typed it.
3. **Try the demo**, then type `USD` as the label on **Investment**: the demo teams' invented costs are left out and a note says why. Type `EUR` again and they are back.

## 5. Costs for teams with no profile here

1. Fresh page (no demo): load the three `../landing-and-demo/profile-*.json` files, then `../numbers-and-privacy/team-pack-costs-only-eur.json`.
2. The message says there are no profiles from Customer Portal and Fleet Insights yet. On **Investment**, an amber note under the currency label names those teams: their costs are kept and show once their profiles are loaded (or try the demo, whose people are in those teams).

