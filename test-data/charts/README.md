# Chart tooltips and dark mode

**What it checks (step A5):** the dots on the value chain's scatter charts show their numbers on hover and on keyboard focus, keep a visible focus ring, and read clearly in dark mode. All files are synthetic: invented handles and teams (ADR-0025). Run `npm run dev` and open the app in a private window.

| File | What it is |
| --- | --- |
| `team-pack-two-assessments.json` | Two invented teams (Team Kestrel, Team Plover), three people each, assessed on 1 October and 15 November 2026, with typed training hours (12 and 3). Fills the "Training hours vs change in Fluency stage" chart, which the demo leaves empty (it needs two assessments per person) |

## 1. AI credits vs output (the demo)

1. **Try the demo**, then **Investment**.
2. In "AI credits vs output", move the pointer onto a dot: a tooltip shows lines added and AI credits per person first, then the team. Move away: it goes.
3. Press Tab until a dot is focused: a ring shows around it and the same tooltip opens. Press Escape: the tooltip hides, the ring stays. Press Enter: it shows again.

## 2. Training hours vs change in Fluency stage

1. On a fresh page, **Choose files** › `team-pack-two-assessments.json`.
2. **Investment**: the "Training hours vs change in Fluency stage" chart shows two dots. Hover or Tab to Team Kestrel: +1 stage, 4 training hours per person, "3 with two assessments".

## 3. Dark mode

1. Switch the theme (top right) to **Dark** and repeat step 1: the dots, ring, bars and tooltip read clearly on the dark cards.
