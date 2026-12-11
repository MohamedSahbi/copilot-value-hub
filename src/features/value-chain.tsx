// Value chain on the Investment tab (ADR-0003, ADR-0004, step 4b): typed costs, three combined charts,
// the Experience lens beside each, and ROI as a range. Every number's wording comes from DEF (ADR-0029).
import { useCallback, useId, useMemo, useState, type ReactNode } from "react";
import { MessageSquareQuote } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { QUESTIONS, type HubSettings, type Lens, type Response } from "@/data/assessment";
import { MONTH_DAYS, oldestExport, usagePeriod, type UserMetric } from "@/data/usage";
import { demoCostsHidden, shownCosts } from "@/data/demo";
import { DEF } from "@/data/definitions";
import { COST_BANDS, COST_KEYS, HOURS_PER_YEAR, applyBand, bandEstimated, bandOf, bandText, hourlyFromYear, type Costs, type TeamCosts } from "@/data/costs";
import { Button } from "@/components/ui/button";
import { missingText, teamValues, voicesFor, type LensCount, type TeamValue } from "@/data/value-chain";
import { ConfidenceBadge, HowCalculated } from "@/features/shared";

const COST_LABEL: Record<(typeof COST_KEYS)[number], { label: string; unit: string }> = {
  paidSeats: { label: "Paid seats", unit: "seats" },
  licencePrice: { label: "Licence price", unit: "per seat per month" },
  creditPrice: { label: "Price per AI credit", unit: "used with the usage export" },
  creditTotal: { label: "AI credits this month", unit: "total, without the usage export" },
  trainingHours: { label: "Training hours", unit: "this month, whole team" },
  practiceHours: { label: "Practice hours", unit: "this month, whole team" },
  hourlyCost: { label: "Hourly cost", unit: "per person hour" },
};

const LENS_LABEL: Record<Lens, string> = { confidence: "Confidence", trust: "Trust in output", frustration: "Frustration", flow: "Flow" };

const num = (n: number, digits = 0) => n.toLocaleString("en", { maximumFractionDigits: digits, minimumFractionDigits: 0 });
const pct = (r: number) => `${r > 0 ? "+" : r < 0 ? "−" : ""}${num(Math.abs(r) * 100)}%`;

export function ValueChain({ records, metrics, settings, costs, onCosts }: {
  records: Response[]; metrics: UserMetric[]; settings: HubSettings; costs: Costs; onCosts: (c: Costs) => void;
}) {
  // The demo's invented EUR costs are left out while the label names another currency, never relabelled.
  const shown = useMemo(() => shownCosts(costs), [costs]);
  const { rows, floor, hidden } = useMemo(() => teamValues(records, metrics, shown, settings), [records, metrics, shown, settings]);
  const period = useMemo(() => usagePeriod(metrics), [metrics]);
  const oldest = useMemo(() => oldestExport(metrics), [metrics]);
  // Teams with costs but no profile on the page (a costs-only pack loaded first): say so, never drop them silently.
  const noProfiles = useMemo(() => {
    const known = new Set(records.map((r) => r.team));
    return Object.keys(shown.teams).filter((t) => Object.keys(shown.teams[t]).length > 0 && !known.has(t)).sort();
  }, [records, shown]);
  // Whole amounts from 100 up, cents below: a range of 1,667 to 3,572 reads better than 1,667.05.
  const money = (n: number) => `${n >= 100 ? num(Math.round(n)) : n.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}${costs.currency ? ` ${costs.currency}` : ""}`;
  const useMetrics = settings.enabled.metrics && metrics.length > 0;
  // The lens counts people in the teams shown only, so a hidden team's answers never appear here either.
  const lensAll = sumLens(rows.map((r) => r.lens));
  // Voices follow the floor worked out from every loaded person, then keep the teams shown (ADR-0032).
  const { wins, pains, painCount } = useMemo(() => {
    const shown = new Set(rows.map((r) => r.team));
    const allPains = voicesFor(records, settings, "Frustration", shown, Infinity);
    return { wins: voicesFor(records, settings, "Win", shown), pains: allPains.slice(0, 4), painCount: allPains.length };
  }, [records, settings, rows]);
  // One win and one frustration per card, different on each card.
  const voicesAt = (i: number) => <Voices wins={wins.slice(i, i + 1)} pains={pains.slice(i, i + 1)} />;
  const heldNotes = (k: keyof TeamValue["held"]) => rows.flatMap((r) => (r.held[k] ? [r.held[k]!] : []));

  if (rows.length === 0) return null;
  return (
    <section aria-labelledby="chain-h" className="space-y-4">
      <div>
        <h2 id="chain-h" className="font-semibold">Value chain</h2>
        <p className="max-w-prose text-sm text-muted-foreground">Investment → Adoption → Depth → Output → Outcome. Each chart says which file or number unlocks it. Beside each one: how people feel, in their own answers.</p>
        {hidden > 0 && <p className="text-xs text-muted-foreground">Left out: {hidden} team{hidden > 1 ? "s" : ""} with fewer than {floor} people. The board combines them.</p>}
        {useMetrics && period && !period.aboutAMonth && (
          <p role="note" data-testid="period-note" className="mt-2 max-w-prose rounded-md border border-amber-700 p-3 text-sm text-amber-900 dark:text-amber-200">
            The usage export covers {period.days} days ({period.first} to {period.last}), {period.days < MONTH_DAYS.min ? "much less" : "much more"} than a month. Costs are for one month and nothing is converted, so seats, credits and return on investment compare different lengths of time. Export about one month (GitHub's 28-day report fits).
            {oldest && <> The oldest rows come from <span className="font-medium" data-testid="oldest-export">{oldest.file}</span> ({oldest.first} to {oldest.last}): people missing from a newer export keep those. To use one month only, remove the usage metrics in Files &amp; data and load the newest export alone.</>}
          </p>
        )}
      </div>

      {settings.costs ? <CostInputs rows={rows} costs={costs} onCosts={onCosts} noProfiles={noProfiles} /> : <p className="rounded-md border p-3 text-sm text-muted-foreground">{COSTS_OFF}</p>}

      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard id="seats" step="Adoption" title="Paid vs active seats"
          locked={!settings.costs ? COSTS_OFF_CARD : !useMetrics ? "Add the usage export (Files & data) to see paid vs active seats." : rows.every((r) => !r.seats) ? "Type paid seats above to see paid vs active seats." : undefined}
          lens={<><LensStrip counts={lensAll} only={["confidence"]} />{voicesAt(0)}</>}
          how={[DEF.seatsActive, DEF.seatsIdle, DEF.activeDays, DEF.people]}>
          <SeatBars rows={rows.filter((r) => r.seats)} money={money} />
          <Held notes={heldNotes("seats")} />
          <NoneMatched teams={rows.filter((r) => r.noneMatched && r.costs.paidSeats !== undefined).map((r) => r.team)} />
        </ChartCard>

        <ChartCard id="train" step="Depth" title="Training hours vs change in Fluency stage"
          locked={!settings.costs ? COSTS_OFF_CARD : !settings.enabled.fluency ? "AI fluency is switched off for this Circle (Settings), so there is no change in stage to show." : rows.every((r) => r.trainingPerPerson === undefined) ? "Type training hours above to see whether training moved Fluency." : rows.every((r) => !r.stageChange) ? "Load the previous team pack too (Files & data): a change needs two assessments per person." : undefined}
          lens={<><LensStrip counts={lensAll} only={["confidence", "flow"]} />{voicesAt(1)}</>}
          how={[DEF.trainingVsStage, DEF.stageChange, DEF.people]}>
          <Scatter label="Training hours vs change in Fluency stage" xLabel="Training hours per person" yLabel="Change in stage"
            points={rows.filter((r) => r.trainingPerPerson !== undefined && r.stageChange).map((r) => ({ id: r.team, x: r.trainingPerPerson!, y: r.stageChange!.mean, note: `${r.stageChange!.people} with two assessments` }))}
            fmtX={(v) => num(v, 1)} fmtY={(v) => `${v > 0 ? "+" : ""}${num(v, 2)}`} zeroY />
          <Held notes={heldNotes("stage")} />
        </ChartCard>

        <ChartCard id="output" step="Output" title="AI credits vs output"
          locked={!useMetrics ? "Add the usage export (Files & data) to see credits vs output." : rows.every((r) => r.credits === undefined || r.linesAdded === undefined) ? "This usage export has no credits or lines added. Use GitHub's per-user report." : undefined}
          lens={<><LensStrip counts={lensAll} only={["trust"]} />{voicesAt(2)}</>}
          how={[DEF.creditsVsOutput, DEF.credits, DEF.linesAdded, DEF.creditsPer100]}>
          <Scatter label="AI credits vs lines added" xLabel="AI credits per person" yLabel="Lines added per person"
            points={rows.filter((r) => r.matched > 0 && r.credits !== undefined && r.linesAdded !== undefined).map((r) => ({ id: r.team, x: r.credits! / r.matched, y: r.linesAdded! / r.matched, note: r.creditsPer100 !== null ? `${num(r.creditsPer100, 2)} credits per 100 lines` : "" }))}
            fmtX={(v) => num(v, 1)} fmtY={(v) => num(v)} />
          <Held notes={heldNotes("output")} />
        </ChartCard>

        <ChartCard id="roi" step="Outcome" title="Return on investment, as a range" locked={!settings.costs ? COSTS_OFF_CARD : undefined}
          lens={<><LensStrip counts={lensAll} only={["frustration"]} note={painCount ? `${painCount} ${painCount === 1 ? "person" : "people"} wrote down a frustration.` : undefined} />{voicesAt(3)}</>}
          how={[DEF.monthlyCost, DEF.hoursSaved, DEF.roi, DEF.breakEven, DEF.roiEstimated]}>
          {rows.some((r) => r.roi && r.cost) && <RoiRanges rows={rows.filter((r) => r.roi && r.cost)} money={money} />}
          <RoiMissing rows={rows.filter((r) => !r.roi || !r.cost)} />
        </ChartCard>
      </div>
    </section>
  );
}

/** Shown where a chart or the inputs need costs per team while they are switched off. */
const COSTS_OFF = DEF.costsOff;
const COSTS_OFF_CARD = DEF.costsOffCard;

function sumLens(list: LensCount[][]): LensCount[] {
  const out = new Map<string, LensCount>();
  for (const l of list) for (const c of l) {
    const cur = out.get(c.questionId) ?? { ...c, disagree: 0, neutral: 0, agree: 0 };
    out.set(c.questionId, { ...cur, disagree: cur.disagree + c.disagree, neutral: cur.neutral + c.neutral, agree: cur.agree + c.agree });
  }
  return [...out.values()];
}

/** "A", "A and B", "A, B and C". */
const listOf = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

// ---------- Inputs ----------
function CostInputs({ rows, costs, onCosts, noProfiles }: { rows: TeamValue[]; costs: Costs; onCosts: (c: Costs) => void; noProfiles: string[] }) {
  const [open, setOpen] = useState(() => rows.every((r) => !r.cost));
  // Ids from the row index, not the team name: two names can clean up to the same text.
  const base = useId();
  const set = (team: string, key: keyof TeamCosts, raw: string) => {
    const n = raw.trim() === "" ? undefined : Number(raw);
    // Start from what is on screen: a demo team hidden under another label starts empty, so its invented EUR numbers never come back.
    const base = shownCosts(costs).teams;
    const cur = { ...((Object.hasOwn(base, team) ? base[team] : undefined) ?? {}) };
    // Leaving a box without changing it changes nothing: a band's hourly cost stays Estimated (PR #74 review).
    if (n === cur[key] || (n === undefined && cur[key] === undefined)) return;
    if (n === undefined || !Number.isFinite(n) || n < 0) delete cur[key]; else cur[key] = n;
    // An hourly cost typed by hand is the lead's own number, no longer the band's estimate (B3c).
    if (key === "hourlyCost") delete cur.hourlyBand;
    // Stamp when this team's costs were typed, so a later-loaded older pack never replaces them.
    onCosts({ ...costs, teams: { ...costs.teams, [team]: cur }, updated: { ...costs.updated, [team]: new Date().toISOString() } });
  };
  return (
    // Open at first when nothing is typed yet; after that the lead decides. Not tied to the data, so it never closes while typing.
    <details className="rounded-lg border bg-card p-4" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer font-medium">Costs per team, this month</summary>
      <p className="mt-2 max-w-prose text-sm text-muted-foreground">Typed in by you. They stay on this page and in your team pack, never in this browser's storage. Leave a box empty if you don't know it: the charts that need it say so.</p>
      <div className="mt-3 grid gap-1.5 sm:w-48">
        <Label htmlFor="cost-currency">Currency label</Label>
        {/* A label typed here is the person's own, even when the demo set it first. */}
        <Input id="cost-currency" value={costs.currency} maxLength={8} placeholder="for example EUR" onChange={(e) => { const { demoCurrency: _demo, ...rest } = costs; void _demo; onCosts({ ...rest, currency: e.target.value.slice(0, 8) }); }} />
      </div>
      {demoCostsHidden(costs) && <p className="mt-2 max-w-prose text-sm text-muted-foreground" data-testid="demo-costs-hidden">The demo's invented costs are in EUR, so they are left out while the label says {costs.currency.trim()}. Leave the demo, or set the label back to EUR to see them.</p>}
      {noProfiles.length > 0 && (
        <p className="mt-2 max-w-prose rounded-md border border-amber-700 p-3 text-sm text-amber-900 dark:text-amber-200" data-testid="costs-no-profiles">
          Costs are loaded for {listOf(noProfiles)}, but no one from {noProfiles.length === 1 ? "that team" : "those teams"} has shared a profile on this page, so {noProfiles.length === 1 ? "it is" : "they are"} not shown. Load their profiles or team pack in Files &amp; data, or check that the team names match.
        </p>
      )}
      <BandPicker rows={rows} costs={costs} onCosts={onCosts} />
      <div className="mt-4 space-y-4">
        {rows.map((r, ti) => (
          <fieldset key={r.team} className="rounded-md border p-3">
            <legend className="px-1 text-sm font-medium">{r.team} <span className="font-normal text-muted-foreground">· {r.n} {r.n === 1 ? "person" : "people"}</span></legend>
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
          </fieldset>
        ))}
      </div>
    </details>
  );
}

function EstimatedBadge() {
  return <Badge variant="outline" className="ml-1.5 border-amber-700 text-amber-900 dark:text-amber-200">Estimated</Badge>;
}

/**
 * Cost quick start (B3c, decision 210): one row of yearly developer cost bands that fills the hourly cost of every team
 * with none typed. Nothing is picked until the lead picks; typed numbers always win (ADR-0004, decision 201).
 */
function BandPicker({ rows, costs, onCosts }: { rows: TeamValue[]; costs: Costs; onCosts: (c: Costs) => void }) {
  const teams = rows.map((r) => r.team);
  const banded = rows.filter((r) => bandEstimated(r.costs));
  const typed = rows.filter((r) => r.costs.hourlyCost !== undefined && !bandEstimated(r.costs));
  // Every team typed its own: nothing to fill, so the picker stays out of the way.
  if (typed.length === rows.length) return null;
  const picked = banded.length && banded.every((r) => r.costs.hourlyBand === banded[0].costs.hourlyBand) ? banded[0].costs.hourlyBand : undefined;
  const pick = (band: number | null) => {
    const shown = shownCosts(costs);
    const r = applyBand(shown, teams, band);
    onCosts({ ...costs, teams: { ...costs.teams, ...Object.fromEntries(r.filled.map((t) => [t, r.costs.teams[t]])) }, updated: r.costs.updated });
  };
  return (
    <div role="group" aria-labelledby="band-h" aria-describedby="band-d" className="mt-4 rounded-md border p-3" data-testid="cost-bands">
      <p id="band-h" className="text-sm font-medium">No hourly cost yet? Pick a typical full cost of a developer</p>
      <p id="band-d" className="max-w-prose text-xs text-muted-foreground">
        Salary plus employer costs, per year{costs.currency.trim() ? `, in ${costs.currency.trim()}` : ""}. It fills the hourly cost of every team that has none typed; a team you type yourself keeps your number. An hour is a year ÷ {HOURS_PER_YEAR.toLocaleString("en-GB")} working hours (about 220 days of 7.3 hours). A modelling choice, not payroll data: ask finance for a better figure.
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {COST_BANDS.map((b) => (
          <Button key={b} type="button" size="sm" variant={picked === b ? "default" : "outline"} aria-pressed={picked === b} onClick={() => pick(b)}>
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


// ---------- Card ----------
function ChartCard({ id, step, title, locked, lens, how, children }: {
  id: string; step: string; title: string; locked?: string; lens: ReactNode; how: string[]; children: ReactNode;
}) {
  return (
    <section aria-labelledby={`${id}-t`} className="flex flex-col gap-3 rounded-lg border bg-card p-4">
      <div>
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{step}</p>
        <h3 id={`${id}-t`} className="font-medium">{title}</h3>
      </div>
      {locked ? <p className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">{locked}</p> : children}
      <div className="border-t pt-3">{lens}</div>
      <HowCalculated><ul className="space-y-1.5">{how.map((h) => <li key={h}>{h}</li>)}</ul></HowCalculated>
    </section>
  );
}

/** Why a team has no value on a chart: its own group is under the floor. */
function Held({ notes }: { notes: string[] }) {
  if (!notes.length) return null;
  return <ul className="space-y-1 text-xs text-muted-foreground">{notes.map((n) => <li key={n}>{n} Hidden, so no one's own numbers show.</li>)}</ul>;
}

/** Teams where no one is matched to the usage export: their seats are not drawn as all idle. */
function NoneMatched({ teams }: { teams: string[] }) {
  if (!teams.length) return null;
  return (
    <p className="text-xs text-muted-foreground">
      No one matched in {teams.join(", ")}. {DEF.seatsNoneMatched}
    </p>
  );
}

/** Each team without an ROI, and what it still needs. */
function RoiMissing({ rows }: { rows: TeamValue[] }) {
  if (!rows.length) return null;
  const why = (r: TeamValue) =>
    r.missing.length ? `type ${missingText(r)}` : r.held.roi ? r.held.roi.replace(/\.$/, "") : "no one in this team answered how much time they save";
  return (
    <div className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">
      <p className="mb-1">No ROI range yet for:</p>
      <ul className="space-y-0.5">{rows.map((r) => <li key={r.team}><span className="font-medium text-foreground">{r.team}</span>: {why(r)}.</li>)}</ul>
    </div>
  );
}

// ---------- Experience lens ----------
function LensStrip({ counts, only, note }: { counts: LensCount[]; only: Lens[]; note?: string }) {
  const list = counts.filter((c) => only.includes(c.lens) && c.disagree + c.neutral + c.agree > 0);
  if (!list.length) return <p className="text-xs text-muted-foreground">How people feel: no answers to these statements yet (question bank 2).</p>;
  return (
    <div className="space-y-2">
      <p className="text-xs font-medium">How people feel</p>
      {list.map((c) => {
        const total = c.disagree + c.neutral + c.agree;
        const prompt = QUESTIONS.find((q) => q.id === c.questionId)?.prompt ?? "";
        const parts = [["disagree", c.disagree, "bg-[var(--viz-neg)]"], ["neutral", c.neutral, "bg-[var(--viz-mid)]"], ["agree", c.agree, "bg-[var(--viz-1)]"]] as const;
        return (
          <div key={c.questionId} className="space-y-1">
            <p className="text-xs"><span className="font-medium">{LENS_LABEL[c.lens]}:</span> <span className="text-muted-foreground">"{prompt}"</span></p>
            <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-sm" aria-hidden="true">
              {parts.map(([k, n, tone]) => n > 0 && <div key={k} className={tone} style={{ width: `${(n / total) * 100}%` }} title={`${n} ${k}`} />)}
            </div>
            <p className="text-xs text-muted-foreground tabular-nums">{c.agree} agree · {c.neutral} neutral · {c.disagree} disagree</p>
          </div>
        );
      })}
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
      <HowCalculated label="How feelings are counted"><p>{DEF.lens}</p></HowCalculated>
    </div>
  );
}

function Voices({ wins, pains }: { wins: { text: string; who: string }[]; pains: { text: string; who: string }[] }) {
  if (!wins.length && !pains.length) return null;
  return (
    <ul className="mt-3 space-y-2" aria-label="In their words">
      {[...wins.map((v) => ({ ...v, kind: "Win" })), ...pains.map((v) => ({ ...v, kind: "Frustration" }))].map((v, i) => (
        <li key={i} className="flex gap-2 text-sm">
          <MessageSquareQuote className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span><span className="font-medium">{v.kind}:</span> "{v.text}" <span className="text-xs text-muted-foreground">({v.who})</span></span>
        </li>
      ))}
    </ul>
  );
}

// ---------- Charts ----------
function SeatBars({ rows, money }: { rows: TeamValue[]; money: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => Math.max(r.seats!.paid, r.seats!.active)));
  return (
    <div className="space-y-3">
      <ul className="space-y-3" aria-hidden="true">
        {rows.map((r) => {
          const s = r.seats!;
          return (
            <li key={r.team} className="space-y-1">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <span className="font-medium">{r.team}</span>
                <span className="tabular-nums text-muted-foreground">{s.active} of {s.paid} active{s.idle ? ` · ${s.idle} idle${s.idleCost !== undefined ? ` (${money(s.idleCost)})` : ""}` : ""}</span>
              </div>
              <div className="relative h-3 rounded-sm bg-[var(--viz-mid)]" style={{ width: `${(s.paid / max) * 100}%` }}>
                <div className="absolute inset-y-0 left-0 rounded-sm bg-[var(--viz-1)]" style={{ width: `${(Math.min(s.active, s.paid) / Math.max(1, s.paid)) * 100}%` }} />
              </div>
              {s.moreActiveThanPaid && <p className="text-xs text-muted-foreground">More active people than paid seats: the export holds people outside this team's seats.</p>}
            </li>
          );
        })}
      </ul>
      <ul className="flex gap-4 text-xs" aria-hidden="true">
        <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-[var(--viz-1)]" />Active</li>
        <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-[var(--viz-mid)]" />Paid, not active</li>
      </ul>
      <div className="sr-only"><table>
        <caption>Paid vs active seats per team</caption>
        <thead><tr><th scope="col">Team</th><th scope="col">Paid</th><th scope="col">Active</th><th scope="col">Idle</th><th scope="col">Idle cost</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.team}><th scope="row">{r.team}</th><td>{r.seats!.paid}</td><td>{r.seats!.active}</td><td>{r.seats!.idle}</td><td>{r.seats!.idleCost !== undefined ? money(r.seats!.idleCost) : "Licence price not typed"}</td></tr>)}</tbody>
      </table></div>
    </div>
  );
}

interface Point { id: string; x: number; y: number; note: string }

function Scatter({ label, xLabel, yLabel, points, fmtX, fmtY, zeroY }: {
  label: string; xLabel: string; yLabel: string; points: Point[]; fmtX: (v: number) => string; fmtY: (v: number) => string; zeroY?: boolean;
}) {
  // The dot under the pointer or keyboard focus: its tooltip shows the same numbers as the table (dataviz: hover layer).
  const [active, setActive] = useState<string | null>(null);
  // The drawn width, so the hit area stays at least 24 px across on a phone too (the viewBox scales it down).
  const [drawn, setDrawn] = useState(440);
  const observe = useCallback((el: SVGSVGElement | null) => {
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([e]) => setDrawn(e.contentRect.width || 440));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  if (!points.length) return <p className="text-sm text-muted-foreground">No team has both numbers yet.</p>;
  const W = 440, H = 260, L = 48, R = 16, T = 16, B = 40;
  const xs = points.map((p) => p.x), ys = points.map((p) => p.y);
  const xMax = Math.max(...xs) * 1.15 || 1;
  let yMin = Math.min(0, ...ys), yMax = Math.max(0, ...ys);
  if (yMin === yMax) yMax = yMin + 1;
  const pad = (yMax - yMin) * 0.15; yMax += pad; if (yMin < 0) yMin -= pad;
  const x = (v: number) => L + (v / xMax) * (W - L - R);
  const y = (v: number) => T + (1 - (v - yMin) / (yMax - yMin)) * (H - T - B);
  const shown = points.find((p) => p.id === active);
  const hitR = Math.max(12, (12 * W) / Math.max(1, drawn));
  const describe = (p: Point) => `${p.id}: ${xLabel} ${fmtX(p.x)}, ${yLabel} ${fmtY(p.y)}${p.note ? `, ${p.note}` : ""}`;
  return (
    <div>
      <div className="relative" onPointerLeave={() => setActive(null)}>
        {/* Each dot can be reached with Tab and read out; the table below holds the same numbers for screen readers. */}
        <svg ref={observe} viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible" role="group" aria-label={label}>
          <g aria-hidden="true">
            <line x1={L} x2={W - R} y1={H - B} y2={H - B} className="stroke-border" />
            <line x1={L} x2={L} y1={T} y2={H - B} className="stroke-border" />
            {zeroY && yMin < 0 && <line x1={L} x2={W - R} y1={y(0)} y2={y(0)} className="stroke-muted-foreground" strokeDasharray="4 4" />}
            <text x={L} y={H - B + 14} textAnchor="middle" className="fill-muted-foreground text-[10px]">0</text>
            <text x={W - R} y={H - B + 14} textAnchor="end" className="fill-muted-foreground text-[10px]">{fmtX(xMax)}</text>
            <text x={L - 6} y={y(yMax) + 4} textAnchor="end" className="fill-muted-foreground text-[10px]">{fmtY(yMax)}</text>
            <text x={L - 6} y={y(yMin) + 4} textAnchor="end" className="fill-muted-foreground text-[10px]">{fmtY(yMin)}</text>
            <text x={(L + W - R) / 2} y={H - 6} textAnchor="middle" className="fill-foreground text-[11px]">{xLabel} →</text>
            <text x={12} y={(T + H - B) / 2} textAnchor="middle" transform={`rotate(-90 12 ${(T + H - B) / 2})`} className="fill-foreground text-[11px]">{yLabel} →</text>
          </g>
          {placeLabels(points, x, y, W).map(({ p, tx, ty, anchor }) => {
            const on = p.id === active;
            return (
              // The label carries the team and both numbers, so the tooltip is not linked again (it would be read twice).
              <g key={p.id} role="img" tabIndex={0} aria-label={describe(p)} data-testid="chart-dot"
                className="group/dot cursor-default outline-none"
                onPointerEnter={() => setActive(p.id)} onFocus={() => setActive(p.id)} onBlur={() => setActive((a) => (a === p.id ? null : a))}
                onKeyDown={(e) => {
                  // Escape hides the tooltip only; focus and its ring stay. Enter or Space brings it back.
                  if (e.key === "Escape") setActive(null);
                  else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setActive(p.id); }
                }}>
                {/* Hit area: at least 24 px across on screen, larger than the 12 px dot, so the pointer need not land dead-centre. */}
                <circle cx={x(p.x)} cy={y(p.y)} r={hitR} fill="transparent" />
                {/* Focus ring from :focus-visible alone, so it never depends on the tooltip; hover adds a softer ring. */}
                <circle cx={x(p.x)} cy={y(p.y)} r={10} fill="none" strokeWidth={2} data-focus-ring=""
                  className={`pointer-events-none ${on ? "stroke-foreground/40" : "stroke-transparent"} group-focus-visible/dot:stroke-ring`} />
                <circle cx={x(p.x)} cy={y(p.y)} r={on ? 7 : 6} fill="var(--viz-1)" data-testid="chart-dot-mark" className="pointer-events-none stroke-card" strokeWidth={2} />
                <text x={tx} y={ty} textAnchor={anchor} aria-hidden="true" className="pointer-events-none fill-foreground text-[11px] font-medium">{p.id}</text>
              </g>
            );
          })}
        </svg>
        {shown && (
          // Values lead, the team name follows (dataviz: tooltips). Text only, never HTML (ADR-0028).
          // Near an edge the tooltip opens towards the middle, so it stays on screen on a phone.
          <div role="tooltip" data-testid="chart-tooltip"
            className={`pointer-events-none absolute z-10 w-max max-w-56 -translate-y-full rounded-md border bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-md ${x(shown.x) / W < 0.3 ? "-translate-x-4" : x(shown.x) / W > 0.7 ? "-translate-x-[calc(100%-1rem)]" : "-translate-x-1/2"}`}
            style={{ left: `${(x(shown.x) / W) * 100}%`, top: `calc(${(y(shown.y) / H) * 100}% - 14px)` }}>
            <p><span className="font-semibold tabular-nums">{fmtY(shown.y)}</span> <span className="text-muted-foreground">{lowerFirst(yLabel)}</span></p>
            <p><span className="font-semibold tabular-nums">{fmtX(shown.x)}</span> <span className="text-muted-foreground">{lowerFirst(xLabel)}</span></p>
            <p className="mt-0.5 font-medium">{shown.id}</p>
            {shown.note && <p className="text-muted-foreground">{shown.note}</p>}
          </div>
        )}
      </div>
      <div className="sr-only"><table>
        <caption>{label}</caption>
        <thead><tr><th scope="col">Team</th><th scope="col">{xLabel}</th><th scope="col">{yLabel}</th><th scope="col">Note</th></tr></thead>
        <tbody>{points.map((p) => <tr key={p.id}><th scope="row">{p.id}</th><td>{fmtX(p.x)}</td><td>{fmtY(p.y)}</td><td>{p.note}</td></tr>)}</tbody>
      </table></div>
    </div>
  );
}

/** "Lines added" → "lines added", but "AI credits" stays: an acronym keeps its capitals. */
const lowerFirst = (t: string) => (/^[A-Z]{2}/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));

/** Picks a label spot per dot (right, left, above, below) that doesn't overlap a label already placed or leave the plot. */
function placeLabels(points: Point[], x: (v: number) => number, y: (v: number) => number, width: number) {
  type Box = { x1: number; x2: number; y1: number; y2: number };
  const boxes: Box[] = [];
  const hit = (b: Box) => b.x1 < 0 || b.x2 > width || boxes.some((o) => b.x1 < o.x2 && b.x2 > o.x1 && b.y1 < o.y2 && b.y2 > o.y1);
  return points.map((p) => {
    const cx = x(p.x), cy = y(p.y), w = p.id.length * 6.5;
    const spots = [
      { tx: cx + 10, ty: cy + 4, anchor: "start" as const, box: { x1: cx + 10, x2: cx + 10 + w, y1: cy - 8, y2: cy + 6 } },
      { tx: cx - 10, ty: cy + 4, anchor: "end" as const, box: { x1: cx - 10 - w, x2: cx - 10, y1: cy - 8, y2: cy + 6 } },
      { tx: cx, ty: cy - 10, anchor: "middle" as const, box: { x1: cx - w / 2, x2: cx + w / 2, y1: cy - 22, y2: cy - 8 } },
      { tx: cx, ty: cy + 20, anchor: "middle" as const, box: { x1: cx - w / 2, x2: cx + w / 2, y1: cy + 8, y2: cy + 22 } },
    ];
    const spot = spots.find((sp) => !hit(sp.box)) ?? spots[0];
    boxes.push(spot.box);
    return { p, ...spot };
  });
}

function RoiRanges({ rows, money }: { rows: TeamValue[]; money: (n: number) => string }) {
  const lo = Math.min(-1, ...rows.map((r) => r.roi!.roi[0]));
  const hi = Math.max(1, ...rows.map((r) => r.roi!.roi[2]));
  const at = (v: number) => `${((v - lo) / (hi - lo)) * 100}%`;
  return (
    <div className="space-y-4">
      <Badge variant="outline" className="border-amber-700 text-amber-900 dark:text-amber-200">Estimated</Badge>
      <ul className="space-y-4">
        {rows.map((r) => {
          const roi = r.roi!, cost = r.cost!;
          return (
            <li key={r.team} className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="flex items-center gap-2 font-medium">{r.team}<ConfidenceBadge n={roi.people} /></span>
                <span className="tabular-nums">{pct(roi.roi[0])} to {pct(roi.roi[2])}, expected {pct(roi.roi[1])}</span>
              </div>
              <div className="relative h-4" aria-hidden="true">
                <div className="absolute inset-y-[7px] right-0 left-0 rounded bg-[var(--viz-mid)]" />
                <div className="absolute inset-y-0 w-px bg-foreground" style={{ left: at(0) }} />
                <div className="absolute inset-y-[5px] rounded bg-[var(--viz-1)] opacity-60" style={{ left: at(roi.roi[0]), width: `calc(${at(roi.roi[2])} - ${at(roi.roi[0])})` }} />
                <div className="absolute top-0 size-4 -translate-x-1/2 rounded-full border-2 border-card bg-[var(--viz-1)]" style={{ left: at(roi.roi[1]) }} />
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-xs text-muted-foreground sm:grid-cols-3">
                <div><dt className="inline">Cost: </dt><dd className="inline tabular-nums text-foreground">{money(cost.total)}</dd></div>
                <div><dt className="inline">Value: </dt><dd className="inline tabular-nums text-foreground">{money(roi.value[0])} to {money(roi.value[2])}</dd></div>
                <div><dt className="inline">Break-even: </dt><dd className="inline tabular-nums text-foreground">{num(roi.breakEven, 1)} h a week each; {roi.aboveBreakEven} of {roi.people} say they save at least that</dd></div>
                {r.seats && r.seats.idleCost !== undefined && <div><dt className="inline">Idle seats: </dt><dd className="inline tabular-nums text-foreground">{money(r.seats.idleCost)}</dd></div>}
              </dl>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-muted-foreground">The line at 0% is where value equals cost. Solid numbers (cost, break-even, idle seats) sit beside every range: the range itself rests on people's own estimates.</p>
    </div>
  );
}
