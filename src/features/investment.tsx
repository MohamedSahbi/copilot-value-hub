import { useMemo } from "react";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Costs } from "@/data/costs";
import { ValueChain } from "@/features/value-chain";
import { DEF } from "@/data/definitions";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/states";
import { cn } from "@/lib/utils";
import { contextKnown, enabledPillars, lowContext, scoreResponse, type HubSettings, type Response } from "@/data/assessment";
import { metricFor, type UserMetric } from "@/data/usage";
import { groupFloor } from "@/data/floors";
import { latestPerPerson } from "@/data/value-chain";
import { ConfidenceBadge, HowCalculated } from "@/features/shared";

/** Split point between low and high on both axes, matching the "below 60" line used elsewhere. Not a benchmark. */
const CUT = 60;
/** Share of a team reporting little hands-on work or an atypical month that turns a low-usage result into "Context first". */
const CONTEXT_SHARE = 0.5;

type Quadrant = "Scale" | "Coach" | "Unblock" | "Check in" | "Context first";
const QUAD: Record<Quadrant, { tone: string; dot: string; advice: string }> = {
  Scale: { tone: "bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-100", dot: "fill-green-700", advice: "High use and high value. Keep the credits, and ask the team to share what works with others." },
  Coach: { tone: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-100", dot: "fill-amber-700", advice: "Used a lot, value lags. Invest in coaching, repo instructions and review flow before adding credits." },
  Unblock: { tone: "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-100", dot: "fill-sky-700", advice: "Valuable where used, but used less. Ask what holds people back: setup, budget rules, time to practise." },
  "Check in": { tone: "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-100", dot: "fill-red-700", advice: "Low use and low value reported. Talk with the team before any decision on credits: the work may not suit AI today, or something is blocking them." },
  "Context first": { tone: "bg-muted text-foreground", dot: "fill-slate-600", advice: "Half or more of the team had little hands-on engineering or an atypical month. Low use is expected; compare with their next assessment, not with other teams." },
};

const avgOf = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);
const rangeOf = (xs: number[]) => (xs.length ? [Math.min(...xs), Math.max(...xs)] as const : null);

export function Investment({ records, metrics, settings, costs, onCosts }: { records: Response[]; metrics: UserMetric[]; settings: HubSettings; costs: Costs; onCosts: (c: Costs) => void }) {
  const chain = <ValueChain records={records} metrics={metrics} settings={settings} costs={costs} onCosts={onCosts} />;
  // One head count on this page: each person once, with their latest assessment (as the value chain counts).
  // The value chain gets every assessment, since a change in Fluency stage needs the earlier one too.
  const people = useMemo(() => latestPerPerson(records), [records]);
  return <div className="space-y-8"><Quadrants records={people} metrics={metrics} settings={settings} />{chain}</div>;
}

function Quadrants({ records, metrics, settings }: { records: Response[]; metrics: UserMetric[]; settings: HubSettings }) {
  const pillars = enabledPillars(settings);
  const useMetrics = settings.enabled.metrics && metrics.length > 0;
  const teams = [...new Set(records.map((r) => r.team))].sort();
  // Smallest group shown, set per Circle (ADR-0032).
  const floor = groupFloor(settings, records);
  const rows = teams.map((t) => {
    const members = records.filter((r) => r.team === t);
    const scores = members.map((r) => scoreResponse(r, pillars, settings.mindsetQuestions));
    const matched = members.filter((m) => metricFor(metrics, m.handle));
    // Value: per person, the average of their delivery value and experience scores.
    const personValue = scores.map((s) => avgOf([s.delivery, s.experience].filter((x): x is number => x !== undefined))).filter((x): x is number => x !== null);
    let usage: number | null = null;
    let usageRange: readonly [number, number] | null = null;
    let usageSource = "";
    if (useMetrics && matched.length > 0) {
      const active = matched.filter((m) => (metricFor(metrics, m.handle)?.activeDays ?? 0) > 0).length;
      usage = Math.round((active / matched.length) * 100);
      usageSource = `${active} of ${matched.length} matched people active in the period`;
    } else {
      const u = scores.map((s) => s.usage).filter((x): x is number => x !== undefined);
      usage = avgOf(u);
      usageRange = rangeOf(u);
      // With the usage export loaded, say why this team still uses self-reported usage.
      usageSource = !u.length ? "" : useMetrics ? "Self-reported: no one in this team is matched to the usage export" : "Self-reported";
    }
    const value = avgOf(personValue);
    const known = members.filter(contextKnown);
    const low = known.filter(lowContext).length;
    const contextShare = known.length ? low / known.length : 0;
    let quad: Quadrant | null = null;
    if (usage !== null && value !== null) {
      quad = usage >= CUT ? (value >= CUT ? "Scale" : "Coach") : value >= CUT ? "Unblock" : "Check in";
      if (usage < CUT && contextShare >= CONTEXT_SHARE) quad = "Context first";
    }
    const fromExport = useMetrics && matched.length > 0;
    return { team: t, dept: members[0].department, n: members.length, usage, usageRange, usageSource, fromExport, value, valueRange: rangeOf(personValue), low, known: known.length, quad };
  }).filter((r) => r.n >= floor);
  const placed = rows.filter((r) => r.quad);

  if (rows.length === 0) return <EmptyState title={`No team has ${floor} or more people yet`} description="The smallest group shown is set in Settings, under Your Circle." />;
  if (placed.length === 0) return <EmptyState title="Turn on Credits & usage and Delivery value or Experience to see where to invest" />;

  const W = 520, H = 400, P = 44;
  const x = (u: number) => P + (u / 100) * (W - 2 * P);
  const y = (v: number) => H - P - (v / 100) * (H - 2 * P);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,34rem)_minmax(0,1fr)]">
        <figure className="rounded-lg border bg-card p-4">
          <figcaption className="mb-2 text-sm font-medium">Teams by usage and value</figcaption>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby="inv-t inv-d" className="w-full">
            <title id="inv-t">Teams by usage and value</title>
            <desc id="inv-d">{placed.map((r) => `${r.team}: usage ${r.usage}, value ${r.value}${r.valueRange ? ` (people range ${r.valueRange[0]} to ${r.valueRange[1]})` : ""}, ${r.quad}`).join("; ")}</desc>
            <rect x={P} y={P} width={W - 2 * P} height={H - 2 * P} className="fill-none stroke-border" />
            <line x1={x(CUT)} x2={x(CUT)} y1={P} y2={H - P} className="stroke-border" strokeDasharray="4 4" />
            <line x1={P} x2={W - P} y1={y(CUT)} y2={y(CUT)} className="stroke-border" strokeDasharray="4 4" />
            {([["Unblock", x(2), y(98)], ["Scale", x(CUT + 2), y(98)], ["Check in", x(2), y(CUT - 4)], ["Coach", x(CUT + 2), y(CUT - 4)]] as const).map(([l, lx, ly]) => (
              <text key={l} x={lx} y={ly + 12} className="fill-muted-foreground text-[11px] font-medium">{l}</text>
            ))}
            <text x={W / 2} y={H - 10} textAnchor="middle" className="fill-foreground text-[12px]">Usage →</text>
            <text x={14} y={H / 2} textAnchor="middle" transform={`rotate(-90 14 ${H / 2})`} className="fill-foreground text-[12px]">Value →</text>
            {[0, 50, 100].map((t) => (
              <g key={t}>
                <text x={x(t)} y={H - P + 14} textAnchor="middle" className="fill-muted-foreground text-[10px]">{t}</text>
                <text x={P - 6} y={y(t) + 3} textAnchor="end" className="fill-muted-foreground text-[10px]">{t}</text>
              </g>
            ))}
            {placed.map((r) => (
              <g key={r.team}>
                {r.valueRange && <line x1={x(r.usage!)} x2={x(r.usage!)} y1={y(r.valueRange[0])} y2={y(r.valueRange[1])} className="stroke-muted-foreground" strokeWidth={2} opacity={0.5} />}
                {r.usageRange && <line x1={x(r.usageRange[0])} x2={x(r.usageRange[1])} y1={y(r.value!)} y2={y(r.value!)} className="stroke-muted-foreground" strokeWidth={2} opacity={0.5} />}
                <circle cx={x(r.usage!)} cy={y(r.value!)} r={6 + Math.min(r.n, 10)} className={cn(QUAD[r.quad!].dot, "stroke-background")} strokeWidth={2} opacity={0.85} />
                <text x={x(r.usage!)} y={y(r.value!) - 12 - Math.min(r.n, 10)} textAnchor="middle" className="fill-foreground text-[11px] font-medium">{r.team}</text>
              </g>
            ))}
          </svg>
          <HowCalculated>
            <ul className="space-y-1.5">
              <li>{DEF.quadDot}</li>
              {rows.some((r) => r.fromExport) && <li>{DEF.quadUsageExport} {DEF.activeDays}</li>}
              {rows.some((r) => !r.fromExport) && <li>{DEF.quadUsageSelf}</li>}
              {useMetrics && rows.some((r) => !r.fromExport) && rows.some((r) => r.fromExport) && (
                <li>Usage export: {rows.filter((r) => r.fromExport).map((r) => r.team).join(", ")}. Self-reported, because no one is matched: {rows.filter((r) => !r.fromExport).map((r) => r.team).join(", ")}.</li>
              )}
              {useMetrics && rows.every((r) => !r.fromExport) && <li>No one in these teams is matched to the usage export, so usage is self-reported for every team. Pair usage logins with profiles in Files &amp; data.</li>}
              <li>{DEF.people}</li>
              <li>{DEF.quadValue}</li>
              <li>{DEF.quadSpread}</li>
              <li>{DEF.quadCut}</li>
              <li>{DEF.quadContext}</li>
              <li>{floor === 1 ? "Every team is shown, even if 1 person shared." : `Teams where fewer than ${floor} people shared are hidden.`} Set in Settings, under Your Circle. {DEF.lowConfidence}</li>
            </ul>
          </HowCalculated>
        </figure>

        <section aria-labelledby="inv-h" className="space-y-4">
          <h2 id="inv-h" className="font-semibold">Recommendation per team</h2>
          <div className="overflow-x-auto rounded-lg border bg-card">
            <Table>
              <TableCaption className="sr-only">Usage, value, work context and recommendation per team</TableCaption>
              <TableHeader><TableRow>
                <TableHead scope="col">Team</TableHead><TableHead scope="col" className="text-right">Usage</TableHead>
                <TableHead scope="col" className="text-right">Value</TableHead><TableHead scope="col">Work context</TableHead><TableHead scope="col">Recommendation</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.team}>
                    <TableHead scope="row" className="align-top font-normal">
                      <span className="font-medium">{r.team}</span>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">{r.dept} · {r.n} {r.n === 1 ? "person" : "people"}<ConfidenceBadge n={r.n} /></div>
                    </TableHead>
                    <TableCell className="text-right align-top tabular-nums">
                      {r.usage ?? "–"}
                      {r.usageRange && <div className="text-xs text-muted-foreground">people {r.usageRange[0]}–{r.usageRange[1]}</div>}
                      <div className="max-w-40 text-xs whitespace-normal text-muted-foreground">{r.usageSource}</div>
                    </TableCell>
                    <TableCell className="text-right align-top tabular-nums">
                      {r.value ?? "–"}
                      {r.valueRange && <div className="text-xs text-muted-foreground">people {r.valueRange[0]}–{r.valueRange[1]}</div>}
                    </TableCell>
                    <TableCell className="align-top text-sm whitespace-normal">{r.known ? `${r.low} of ${r.known} had a light or atypical month` : "Not answered"}</TableCell>
                    <TableCell className="max-w-sm align-top whitespace-normal">
                      {r.quad ? (<><Badge variant="outline" className={cn("mb-1 border-transparent", QUAD[r.quad].tone)}>{r.quad}</Badge><p className="text-sm">{QUAD[r.quad].advice}</p></>) : "–"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <p className="rounded-md border p-3 text-sm">This view starts a conversation with each team. It is not a judgement of teams or people, and it never rates individuals.</p>
        </section>
      </div>
    </div>
  );
}
