// "Costs for <team>, this month" on `/value` (B5b, Mohamed's pick A, 11 Dec): what the lead types per team, under the
// cost card it fills. A form, never a ranking: each team shows only its inputs and whether it counts yet, no cost total
// per team (spec section 8, rule 4; ADR-0040). Moved from Investment on `/explore`, which B5b retires.
import { useId, useState } from "react";
import { ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { COST_BANDS, COST_KEYS, HOURS_PER_YEAR, applyBand, bandEstimated, bandOf, bandText, hourlyFromYear, type Costs, type TeamCosts } from "@/data/costs";
import { demoCostsHidden, shownCosts } from "@/data/demo";
import { MONTH_DAYS, oldestExport, usagePeriod, type UserMetric } from "@/data/usage";
import { missingText, type TeamValue } from "@/data/value-chain";

const COST_LABEL: Record<(typeof COST_KEYS)[number], { label: string; unit: string }> = {
  paidSeats: { label: "Paid seats", unit: "seats" },
  licencePrice: { label: "Licence price", unit: "per seat per month" },
  creditPrice: { label: "Price per AI credit", unit: "used with the usage export" },
  creditTotal: { label: "AI credits this month", unit: "total, without the usage export" },
  trainingHours: { label: "Training hours", unit: "this month, whole team" },
  practiceHours: { label: "Practice hours", unit: "this month, whole team" },
  hourlyCost: { label: "Hourly cost", unit: "per person hour" },
};

/** "A", "A and B", "A, B and C". */
const listOf = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/** Whether a team counts in the cost and the return yet, in words. */
function status(r: TeamValue, floor: number): { ok: boolean; text: string } {
  if (r.cost && r.roi) return { ok: true, text: "Counted in the cost and the return." };
  if (!r.cost) return { ok: false, text: `Not counted yet: missing ${missingText(r)}.` };
  return { ok: false, text: r.held.roi ? `Not counted yet: fewer than ${floor} people answered how much time they save.` : "Not counted yet: no one answered how much time they save." };
}

export function CostForm({ rows, title, costs, onCosts, noProfiles, floor, metrics }: {
  rows: TeamValue[]; title: string; costs: Costs; onCosts: (c: Costs) => void; noProfiles: string[]; floor: number; metrics: UserMetric[];
}) {
  const period = usagePeriod(metrics);
  const oldest = oldestExport(metrics);
  // Ids from the row index, not the team name: two names can clean up to the same text.
  const base = useId();
  const set = (team: string, key: keyof TeamCosts, raw: string) => {
    const n = raw.trim() === "" ? undefined : Number(raw);
    // Start from what is on screen: a demo team hidden under another label starts empty, so its invented EUR numbers never come back.
    const shown = shownCosts(costs).teams;
    const cur = { ...((Object.hasOwn(shown, team) ? shown[team] : undefined) ?? {}) };
    // Leaving a box without changing it changes nothing: a band's hourly cost stays Estimated (PR #74 review).
    if (n === cur[key] || (n === undefined && cur[key] === undefined)) return;
    if (n === undefined || !Number.isFinite(n) || n < 0) delete cur[key]; else cur[key] = n;
    // An hourly cost typed by hand is the lead's own number, no longer the band's estimate (B3c).
    if (key === "hourlyCost") delete cur.hourlyBand;
    // Stamp when this team's costs were typed, so a later-loaded older pack never replaces them.
    onCosts({ ...costs, teams: { ...costs.teams, [team]: cur }, updated: { ...costs.updated, [team]: new Date().toISOString() } });
  };
  return (
    <section aria-labelledby="cost-form-h" className="space-y-3 rounded-lg border bg-card p-4 print:hidden" data-testid="cost-form">
      <h3 id="cost-form-h" className="text-base font-semibold tracking-tight">{title}</h3>
      <p className="max-w-prose text-sm text-muted-foreground">Typed in by you. They stay on this page and in your team pack, never in this browser's storage. Leave a box empty if you don't know it: the cost card above says what is missing.</p>
      {period && !period.aboutAMonth && (
        <p role="note" data-testid="period-note" className="max-w-prose rounded-md border border-amber-700 p-3 text-sm text-amber-900 dark:text-amber-200">
          The usage export covers {period.days} days ({period.first} to {period.last}), {period.days < MONTH_DAYS.min ? "much less" : "much more"} than a month. Costs are for one month and nothing is converted, so seats, credits and return on investment compare different lengths of time. Export about one month (GitHub's 28-day report fits).
          {oldest && <> The oldest rows come from <span className="font-medium" data-testid="oldest-export">{oldest.file}</span> ({oldest.first} to {oldest.last}): people missing from a newer export keep those. To use one month only, remove the usage metrics in Files &amp; data and load the newest export alone.</>}
        </p>
      )}
      <div className="grid gap-1.5 sm:w-48">
        <Label htmlFor="cost-currency">Currency label</Label>
        {/* A label typed here is the person's own, even when the demo set it first. */}
        <Input id="cost-currency" value={costs.currency} maxLength={8} placeholder="for example EUR" onChange={(e) => { const next = { ...costs, currency: e.target.value.slice(0, 8) }; delete next.demoCurrency; onCosts(next); }} />
      </div>
      {demoCostsHidden(costs) && <p className="max-w-prose text-sm text-muted-foreground" data-testid="demo-costs-hidden">The demo's invented costs are in EUR, so they are left out while the label says {costs.currency.trim()}. Leave the demo or change the label back to see them.</p>}
      {noProfiles.length > 0 && (
        <p className="max-w-prose rounded-md border border-amber-700 p-3 text-sm text-amber-900 dark:text-amber-200" data-testid="costs-no-profiles">
          Costs are loaded for {listOf(noProfiles)}, but no one from {noProfiles.length === 1 ? "that team" : "those teams"} has shared a profile on this page, so {noProfiles.length === 1 ? "it is" : "they are"} not shown. Load their profiles or team pack in Files &amp; data, or check that the team names match.
        </p>
      )}
      {rows.length === 0 ? (
        <p className="text-sm" data-testid="cost-form-none">Costs are typed per team with at least {floor} people. Smaller teams are combined on the boards, so their costs aren't counted on their own. Pick another team above, or "All teams".</p>
      ) : (
        <>
          <BandPicker rows={rows} costs={costs} onCosts={onCosts} />
          {/* Many teams fold, one line each with the status in words, so ten teams stay short (Mohamed's pick A, 12 Dec).
              One team, picked above, shows its boxes open. */}
          {rows.length > 1 && <p className="text-xs text-muted-foreground" data-testid="cost-counted">{rows.filter((r) => status(r, floor).ok).length} of {rows.length} teams counted. Open a team to type its costs.</p>}
          <div className={rows.length > 1 ? "space-y-2" : "space-y-4"}>
            {rows.map((r, ti) => {
              const s = status(r, floor);
              const statusLine = <span className={`text-sm ${s.ok ? "text-primary" : "text-amber-900 dark:text-amber-200"}`} data-testid="cost-status">{s.text}</span>;
              const people = <span className="font-normal text-muted-foreground">· {r.n} {r.n === 1 ? "person" : "people"}</span>;
              const boxes = (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {COST_KEYS.map((k) => {
                    const id = `${base}-${ti}-${k}`;
                    return (
                      <div key={k} className="grid gap-1">
                        <Label htmlFor={id} className="text-xs">{COST_LABEL[k].label}{k === "hourlyCost" && bandEstimated(r.costs) && <EstimatedBadge />}</Label>
                        <CostInput id={id} value={r.costs[k]} estimated={k === "hourlyCost" && bandEstimated(r.costs)}
                          hint={k === "hourlyCost" && bandOf(r.costs) !== undefined ? `${COST_LABEL[k].unit}, from the ${bandText(bandOf(r.costs)!, costs.currency)} band` : COST_LABEL[k].unit}
                          onCommit={(v) => set(r.team, k, v)} />
                      </div>
                    );
                  })}
                </div>
              );
              if (rows.length === 1) return (
                <fieldset key={r.team} className="rounded-md border p-3">
                  <legend className="px-1 text-sm font-medium">{r.team} {people}</legend>
                  {boxes}
                  <p className="mt-2">{statusLine}</p>
                </fieldset>
              );
              return (
                <details key={r.team} className="group rounded-md border" data-testid="cost-team">
                  <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-2 gap-y-1 rounded-md px-3 py-2 focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90" aria-hidden="true" />
                    <span className="text-sm font-medium">{r.team} {people}</span>
                    <span className="sm:ml-auto">{statusLine}</span>
                  </summary>
                  <fieldset className="px-3 pb-3">
                    <legend className="sr-only">{r.team} · {r.n} {r.n === 1 ? "person" : "people"}</legend>
                    {boxes}
                  </fieldset>
                </details>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}

function EstimatedBadge() {
  return <Badge variant="outline" className="ml-1.5 border-amber-700 text-amber-900 dark:text-amber-200">Estimated</Badge>;
}

/**
 * Cost quick start (B3c, decision 213): one row of yearly developer cost bands that fills the hourly cost of every team
 * shown with none typed. Nothing is picked until the lead picks; typed numbers always win (ADR-0004, decision 201).
 * A band needs a currency label first, so "120,000 a year" never shows without one (PR #74 review).
 */
function BandPicker({ rows, costs, onCosts }: { rows: TeamValue[]; costs: Costs; onCosts: (c: Costs) => void }) {
  const teams = rows.map((r) => r.team);
  const banded = rows.filter((r) => bandEstimated(r.costs));
  const typed = rows.filter((r) => r.costs.hourlyCost !== undefined && !bandEstimated(r.costs));
  // Every team typed its own: nothing to fill, so the picker stays out of the way.
  if (typed.length === rows.length) return null;
  const currency = costs.currency.trim();
  const picked = banded.length && banded.every((r) => r.costs.hourlyBand === banded[0].costs.hourlyBand) ? banded[0].costs.hourlyBand : undefined;
  const pick = (band: number | null) => {
    const shown = shownCosts(costs);
    const r = applyBand(shown, teams, band);
    onCosts({ ...costs, teams: { ...costs.teams, ...Object.fromEntries(r.filled.map((t) => [t, r.costs.teams[t]])) }, updated: r.costs.updated });
  };
  return (
    <div role="group" aria-labelledby="band-h" aria-describedby="band-d" className="rounded-md border p-3" data-testid="cost-bands">
      <p id="band-h" className="text-sm font-medium">No hourly cost yet? Pick a typical full cost of a developer</p>
      <p id="band-d" className="max-w-prose text-xs text-muted-foreground">
        Salary plus employer costs, per year{currency ? `, in ${currency}` : ""}. It fills the hourly cost of every team here that has none typed; a team you type yourself keeps your number. An hour is a year ÷ {HOURS_PER_YEAR.toLocaleString("en-GB")} working hours. Marked Estimated.
      </p>
      {!currency && <p className="mt-2 text-sm" data-testid="band-needs-currency">Type a currency label above first, so the amounts say what they are in.</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        {COST_BANDS.map((b) => (
          <Button key={b} type="button" size="sm" variant={picked === b ? "default" : "outline"} aria-pressed={picked === b} disabled={!currency} onClick={() => pick(b)}>
            {bandText(b, costs.currency)} · {hourlyFromYear(b)} an hour
          </Button>
        ))}
        {banded.length > 0 && <Button type="button" size="sm" variant="ghost" onClick={() => pick(null)}>Clear the band</Button>}
      </div>
      {banded.length > 0 && (
        <p className="mt-2 text-xs" data-testid="band-filled">
          Estimated from a band: {listOf(banded.map((r) => r.team))}.{typed.length > 0 && ` Kept as typed: ${listOf(typed.map((r) => r.team))}.`}
        </p>
      )}
    </div>
  );
}

/** Keeps the typed text while editing and saves on blur, so "1." or an empty box doesn't jump around. */
function CostInput({ id, value, hint, estimated, onCommit }: { id: string; value?: number; hint: string; estimated?: boolean; onCommit: (v: string) => void }) {
  const [text, setText] = useState(value === undefined ? "" : String(value));
  const [shown, setShown] = useState(value);
  if (shown !== value) { setShown(value); setText(value === undefined ? "" : String(value)); }
  return (
    <>
      <Input id={id} type="number" inputMode="decimal" min={0} step="any" value={text} aria-describedby={`${id}-hint`} className={estimated ? "border-amber-700" : undefined}
        onChange={(e) => setText(e.target.value)} onBlur={() => onCommit(text)} />
      <span id={`${id}-hint`} className="text-xs text-muted-foreground">{hint}</span>
    </>
  );
}
