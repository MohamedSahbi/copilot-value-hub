# Value board (`/value`)

**What it checks (step B3a):** the VP board, "Is AI paying off?": the "Since the start" strip (changes in plain words, arrows only for direction), work delivered per person a week with PR size from the delivery file (OUT-01, OUT-04), time to ship with failed releases (OC-01, OC-02), how much work people hand to AI for every team (DEP-01), the time people say they save (EXP-01), value stories (OC-06), the cost line with break-even and the share of saved time (INV-01, INV-03), "Costs per team" off by default, and the one-page export. All files are synthetic: the invented team Osprey (ADR-0025). Run `npm run dev` and open the app in a private window.

| File | What it is |
| --- | --- |
| `delivery-osprey-13-weeks.csv` | A delivery file for team Osprey, 13 weeks from 31 Aug 2026: merged PRs, PR size, lead time, deployments and failed releases. No names |
| `../adapter-layer/team-pack-osprey-profiles.json` | 5 profiles in team Osprey, each saying they save 4 to 8 hours a week (reused) |
| `../team-board/usage-osprey-september.ndjson`, `../team-board/usage-osprey-october-november.ndjson` | The usage export for the same five handles (reused) |

## 1. Empty board and the demo

1. Open the app and click **Is AI paying off?** You see "Nothing is loaded yet", which names the three kinds of files, with **Load your own files** first and **Try the demo** next to it.
2. Click **Try the demo**. You stay on the board, with the demo bar on top. You see "Since the start" with four changes ("▲ … more" work delivered, "▼ … faster" time to ship, failed releases, time saved), then **What changed**, **What people say** (three invented value stories) and **What it costs**, which says cost is off for this Circle.
3. Click **Settings** at the bottom, switch on **Costs per team**, and click **Value** in the menu. **Cost, break-even and return** shows this month's cost, the cost per merged PR, and break-even hours. The return says "No return shows until you set the share".
4. Click **50%**. The return shows a range ("Between … and …, about …"). Type `120` in the box: it asks for a whole number from 1 to 100, and the return goes away.
5. Click **Leave the demo**: the board is empty again.

## 2. Your own files

1. Click **Load your own files** (Files & data opens). Load the Osprey team pack, both usage files and `delivery-osprey-13-weeks.csv`. Click **Value** in the menu.
2. **Since the start** compares 2 Nov to 29 Nov 2026 with 31 Aug to 27 Sept 2026:
   - **▲ 50% more**, Work delivered per person: "1.8 merged pull requests (PRs) a week, was 1.2."
   - **▼ 30% faster**, Time to ship: "2.7 days from first change to production, was 3.8 days."
   - **Same**, Releases that failed: "6% of releases failed, was 6%."
   - **4 to 8 h**, Time people say they save: "5 of 5 people answered."
3. **Work delivered per person a week**: "36 merged in the 4 weeks by 1 team; 5 people used Copilot then", PR size "142 lines changed, typical, was 115" (rounded).
4. **Phases: how much work people hand to AI**: Assist 3 at the start, 2 now; Delegate 0 then, 1 now. Counts only, no arrows.
5. **Value stories**: "No story yet." Click **Add a value story**, fill in a title, pick Osprey and a kind of value, type 1000 and 5000, and save. The story shows with "1,000 to 5,000". Click the bin to remove it.
6. Click **Export one page**: the browser's print window opens with the board only (no menu or buttons). Cancel it.

## 3. Too few pull requests

1. Open `delivery-osprey-13-weeks.csv` in a text editor, set `prs_merged` to `2` on every row, save it as a new file and load it. Work delivered, time to ship and failed releases say "Not enough pull requests" and show no number.
