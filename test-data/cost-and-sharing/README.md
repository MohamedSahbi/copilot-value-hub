# Cost quick start and sharing your result with your lead (step B3c)

**What it checks:** a typical developer cost fills an empty hourly cost in the costs form on **Value**, marked Estimated, and the cost card says so; a developer shares their latest result from "Where am I with AI?" with their lead only when they tick it, each time; the lead sees counts on `/team`, never who. All data is synthetic: invented people and teams (ADR-0025).

| File | What it is |
| --- | --- |
| `team-pack-harbour-shared-results.json` | The Harbour Circle's pack (team Osprey, 5 people, "Costs per team" on, EUR). All five shared their result; Osprey has costs but no hourly cost typed |
| `../me-quick-pass/profile-dev-kite-two-results.json` | A developer's own profile file with two results (latest: Go agentic, Explorer, 30 Nov 2026) |

Run `npm run dev` and open the app in a private window (or choose "Forget me on this device" first).

## 1. Share your result with your lead

1. Open `#/?circle=Harbour&view=team&min=5&cost=1`: it opens **Where am I with AI?** (since B5a PR 2).
2. In **Your files**, choose **Open your profile file** and pick `profile-dev-kite-two-results.json`; answer **Yes, it's mine**.
3. Choose **Download profile file**. You see the tick **Share my latest result with my lead: Go agentic, Fluency stage Explorer (30 Nov 2026)**, unticked, with "never who, and only once 5 or more have shared".
4. Tick it and **Download**. The file holds `"sharedResult": { "date": "2026-11-30", "quadrant": "agentic", "stage": "Explorer" }` and nothing else new.
5. Open the dialog again: the tick is empty again. Download without it: the file has no `sharedResult`.

## 2. What the lead sees on /team

1. In a new private window open `#/files`, choose **Load files** and pick `team-pack-harbour-shared-results.json`.
2. Open **Team**. The card **Where people say they are** reads "5 of 5 people in this team shared", then People per result: Lead and orchestrate 1, Go agentic 2, Strengthen foundations 1, Grow step by step 1, and "AI Fluency stage: Strategist 1 · Collaborator 2 · Explorer 2". No names.
3. With the demo (**Try the demo** on `/team`), team Customer Portal shows "4 of 5 people in this team shared" and "Not enough shared yet: counts show once 5 or more people share".

## 3. Pick a typical developer cost

1. Open **Value**. Under the cost card, in **Costs per team, this month**, you see **No hourly cost yet? Pick a typical full cost of a developer** with four buttons (60,000 to 160,000 EUR a year), none picked.
2. Choose **90,000 EUR a year · 56 an hour**. Osprey's **Hourly cost** shows 56 with an amber edge, the **Estimated** badge and "from the 90,000 EUR a year band". The line under the buttons says "Estimated from a band: Osprey."
3. Type 70 in Osprey's **Hourly cost** and leave the box: the badge goes; the line now says "Kept as typed" when another team uses the band.
4. Pick the band again (or **Clear the band**). The cost card above, **Cost, break-even and return**, says "Estimated hourly cost for Osprey (90,000 EUR a year band)". Each number says how sure it is: **This month costs** "Partly estimated", then seats and AI credits "Solid" and training and practice "Estimated"; **Break-even** "Estimated"; **It brings back** "Estimated". With a typed hourly cost instead, the cost and break-even say "Solid" and the two lines go.

## 4. An older invite keeps cost on

1. In a browser set up for Harbour with cost on (step 2 above), open `#/?circle=Harbour&view=team&min=5` (an invite made before this step, without `cost=`). **Costs per team** stays on in Settings. A newer invite always ends in `cost=1` or `cost=0`.
