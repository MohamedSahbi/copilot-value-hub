# Numbers and privacy fixes (step 5b)

**What it checks:** a missing number is named, never shown as 0; costs-only team packs; two currencies; "Is this you?"; two Fluency machines; and the lead's handle. All files are synthetic: invented handles, names and teams (ADR-0025). Run `npm run dev` and open the app. It opens on the landing page: click **Try the demo** first, and again after each reload, to get the sample teams these steps use.

| File | What it is |
| --- | --- |
| `fluency-work-laptop.json`, `fluency-home-laptop.json` | Two AI Fluency exports from two machines with the same stages |
| `team-pack-costs-only-eur.json` | A team pack with costs for Customer Portal and Fleet Insights (EUR), no profiles, no settings |
| `team-pack-costs-only-usd.json` | The same for Tools Connectivity, in USD |
| `usage-customer-portal-no-credits.ndjson` | A usage export with no AI credits; `dev-radek-sample` has no code generations |
| `profile-without-handle.json` | A profile file with no GitHub handle (Robin Example) |

## 1. Two Fluency files, then remove them

1. **Self-assessment** › attach both Fluency files. Both are listed and "Your 2 files are added together" shows; the prompt stages are filled in.
2. Remove both. A note says the stages stay as your answers, with **Clear those stages**. Click it: the stages are cleared.

## 2. Costs only, and two currencies

1. Reload. **Files & data** › load `team-pack-costs-only-eur.json`. You should see "Loaded costs for Customer Portal, Fleet Insights" and not "no profiles found". Your Circle name in Settings does not change.
2. Load `team-pack-costs-only-usd.json`. A dialog asks "Costs in EUR and USD. Which label should this page use?" and says costs are not converted. Pick **Keep EUR**: Investment › Currency label shows EUR.
3. Reload. Load `team-pack-costs-only-eur.json` and `team-pack-costs-only-usd.json` together. The same dialog asks; pick **Use USD**: Investment › Currency label shows USD.

## 3. Usage without credits

1. Reload. **Files & data** › load the `.ndjson` file and `team-pack-costs-only-eur.json` together.
2. In the usage table, `dev-radek-sample`'s code generations say **Not in the file**, not 0.
3. **Investment**: Fleet Insights says no one is matched to the usage export (not every seat idle), the quadrant panel says which teams use self-reported usage, and the ROI range says this export has no AI credits.

## 4. Sections switched off

**Settings** › switch off **Experience** and **AI fluency**. **Investment** › Value chain: no "I feel confident…" lens, and "AI fluency is switched off for this Circle".

## 5. "Is this you?"

1. Settings › **Forget me on this device**, then **Profile & tips** › **Open your profile file** › `profile-without-handle.json`.
2. A dialog asks "Is this you?" with Robin Example's name and team. **No, don't open it** leaves the page as it was; **Yes, it's mine** opens it.

## 6. Another Circle's invite

1. Open `/#/?circle=Rainbow%20Otters&view=team`, then `/#/?circle=Blue%20Herons&view=team`. The second asks "Join the Circle "Blue Herons"?" with **Join Blue Herons** and **Keep Rainbow Otters**. Opening the same Circle again asks nothing.

## 7. The lead's handle

1. Self-assessment › type a handle (for example `ana-dev`) and save. **Settings** › Your Circle: with the lead field empty, a button offers **Use ana-dev, the handle from your Self-assessment**.
2. Forget me, then type a lead handle in Settings and leave the field: the Self-assessment now starts with that handle.

## 8. No dark flash

Choose **Dark** in the header and reload with a light OS theme: the page never shows light first.

## 9. Section links

On **Self-assessment**, right-click a section link › Open in new tab: the new tab opens that section, not "Page not found".

## 10. Costs per team switch, "What to do next" and "On this page"

No files needed: the built-in sample is enough (**Try the demo** on the landing page).

1. **Investment**: beside the chart, "What to do next" shows one card per group (for example **Scale**: Customer Portal, Tools Connectivity) with its advice once. The numbers per team are in the "Per team" table below. Team names on the chart don't overlap.
2. **Settings** › Leader tools › switch off **Costs per team**. Investment has no cost inputs, and the seats, training and return on investment cards say they need costs per team. Reload: still off. Switch it on again: the costs come back.
3. On a normal screen, the **On this page** button sits in the bottom-right corner: it lists the sections of the open tab; pick one to jump there. On a screen 1700 px wide or more, the list stays open in the right margin and marks where you are.
