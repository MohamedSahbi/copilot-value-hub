// The card every board is made of (Backlog row from B4: `/team` and `/project` each had their own): a title, its
// confidence label and KPI links, one line on what it shows and which file fills it, then the numbers (DESIGN.md, Cards).
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";

export function ConfidenceLabel({ children }: { children: string }) {
  return <Badge variant="outline" title="How sure this number is: Solid comes straight from a file, Measured is worked out from it, Estimated rests on a choice or on what people say.">{children}</Badge>;
}

export function KpiLinks({ kpis }: { kpis: readonly string[] }) {
  return <>{kpis.map((k) => <Link key={k} to={{ pathname: "/reference", search: `?kpi=${k}` }} className="underline underline-offset-4 hover:text-foreground">{k}</Link>)}</>;
}

/** One card. `hero`: the board's one full-width answer card with the wash fill (DESIGN.md, "One hero per board"). */
export function Tile({ id, title, kpis, label, intro, hero, wide, children }: {
  id: string; title: string; kpis: readonly string[]; label?: string; intro: ReactNode; hero?: boolean; wide?: boolean; children: ReactNode;
}) {
  return (
    <section aria-labelledby={`${id}-h`} className={`space-y-3 rounded-lg border p-4 break-inside-avoid ${hero ? "bg-muted/40 sm:p-6" : "bg-card"}${wide ? " md:col-span-2" : ""}`} data-testid={`tile-${id}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 id={`${id}-h`} className={`${hero ? "text-lg" : "text-base"} font-semibold tracking-tight`}>{title}</h2>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">{label && <ConfidenceLabel>{label}</ConfidenceLabel>}<KpiLinks kpis={kpis} /></div>
      </div>
      <p className="text-sm text-muted-foreground">{intro}</p>
      {children}
    </section>
  );
}
