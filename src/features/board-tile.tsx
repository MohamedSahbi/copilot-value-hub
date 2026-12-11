// The card every board is made of (Backlog row from B4: `/team` and `/project` each had their own): a title, one line
// on what it shows and which file fills it, one line on how sure it is and where it is defined, then the numbers
// (DESIGN.md, Cards).
import { Fragment, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { kpiName } from "@/data/kpi-names";

/** "How sure: Solid", in words, never a badge that explains itself only on hover (Q2, F12; DESIGN.md, Confidence). */
export function HowSure({ label, className = "" }: { label: string; className?: string }) {
  return <span className={className}>How sure: <span className="font-medium text-foreground">{label}</span></span>;
}

/** Links to each KPI's entry on Reference, by its name, not its code (Q2, F11). */
export function KpiLinks({ kpis }: { kpis: readonly string[] }) {
  return <>Definition: {kpis.map((k, i) => (
    <Fragment key={k}>{i > 0 && ", "}<Link to={{ pathname: "/reference", search: `?kpi=${k}` }} className="underline underline-offset-4 hover:text-foreground">{kpiName(k)}</Link></Fragment>
  ))}</>;
}

/** One card. `hero`: the board's one full-width answer card with the wash fill (DESIGN.md, "One hero per board"). */
export function Tile({ id, title, kpis, label, intro, hero, wide, children }: {
  id: string; title: string; kpis: readonly string[]; label?: string; intro: ReactNode; hero?: boolean; wide?: boolean; children: ReactNode;
}) {
  return (
    <section aria-labelledby={`${id}-h`} className={`space-y-3 rounded-lg border p-4 break-inside-avoid ${hero ? "bg-muted/40 sm:p-6" : "bg-card"}${wide ? " md:col-span-2" : ""}`} data-testid={`tile-${id}`}>
      <h2 id={`${id}-h`} className={`${hero ? "text-lg" : "text-base"} font-semibold tracking-tight`}>{title}</h2>
      <p className="text-sm text-muted-foreground">{intro}</p>
      {/* Its own row, as in the option picked (Q2, F11-F12): tucked under the intro it read as part of it. */}
      <p className="text-xs text-muted-foreground" data-testid="tile-meta">{label && <><HowSure label={label} /> · </>}<KpiLinks kpis={kpis} /></p>
      {children}
    </section>
  );
}
