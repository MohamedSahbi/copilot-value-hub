// The card every board is made of (Backlog row from B4: `/team` and `/project` each had their own): a title with how
// sure it is in the corner, one line on what it shows and which file fills it, the numbers, then where it is defined
// (DESIGN.md, Cards; option E, picked by the owner on 11 Dec).
import { Fragment, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { kpiName } from "@/data/kpi-names";

/** "How sure: [Solid]": the badge with its label in words, never a badge that explains itself only on hover (Q2, F12). */
export function HowSure({ label, className = "" }: { label: string; className?: string }) {
  return <span className={`inline-flex items-center gap-1.5 text-xs text-muted-foreground ${className}`}>How sure:<Badge variant="outline">{label}</Badge></span>;
}

/** Links to each KPI's entry on Reference, by its name, not its code (Q2, F11). */
export function KpiLinks({ kpis }: { kpis: readonly string[] }) {
  return <>Definition in Reference: {kpis.map((k, i) => (
    <Fragment key={k}>{i > 0 && ", "}<Link to={{ pathname: "/reference", search: `?kpi=${k}` }} className="underline underline-offset-4 hover:text-foreground">{kpiName(k)}</Link></Fragment>
  ))}</>;
}

/** One card. `hero`: the board's one full-width answer card with the wash fill (DESIGN.md, "One hero per board"). */
export function Tile({ id, title, kpis, label, intro, hero, wide, children }: {
  id: string; title: string; kpis: readonly string[]; label?: string; intro: ReactNode; hero?: boolean; wide?: boolean; children: ReactNode;
}) {
  return (
    <section aria-labelledby={`${id}-h`} className={`space-y-3 rounded-lg border p-4 break-inside-avoid ${hero ? "bg-muted/40 sm:p-6" : "bg-card"}${wide ? " md:col-span-2" : ""}`} data-testid={`tile-${id}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 id={`${id}-h`} className={`${hero ? "text-lg" : "text-base"} font-semibold tracking-tight`}>{title}</h2>
        {label && <HowSure label={label} />}
      </div>
      <p className="text-sm text-muted-foreground">{intro}</p>
      {children}
      {/* A card with no KPI (context, such as people's words) has no definition to link. */}
      {kpis.length > 0 && <p className="text-xs text-muted-foreground" data-testid="tile-meta"><KpiLinks kpis={kpis} /></p>}
    </section>
  );
}
