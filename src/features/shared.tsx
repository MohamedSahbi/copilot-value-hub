import { useRef } from "react";
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart } from "recharts";
import { ChevronDown, Info, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { cn } from "@/lib/utils";
import { ALL } from "@/features/util";
import { LEVEL_TONE, PILLARS, levelOf, type PillarId, type PillarScores } from "@/data/assessment";
import { LOW_CONFIDENCE_TEXT, lowConfidence } from "@/data/floors";

export function LevelBadge({ score }: { score: number | null | undefined }) {
  if (score === null || score === undefined) return <span className="text-sm text-muted-foreground">–</span>;
  const level = levelOf(score);
  return (
    <Badge variant="outline" className={cn("gap-1.5 border-transparent", LEVEL_TONE[level].cell)}>
      <span className={cn("size-2 rounded-full", LEVEL_TONE[level].dot)} aria-hidden="true" />
      {level} · {score}
    </Badge>
  );
}

/** A label, never a block: under 5 people one person's week moves the average a lot (ADR-0032). */
export function ConfidenceBadge({ n }: { n: number }) {
  if (!lowConfidence(n)) return null;
  return (
    <Badge variant="outline" title={LOW_CONFIDENCE_TEXT} className="border-amber-700 text-amber-900 dark:text-amber-200">
      Low confidence · {n} {n === 1 ? "person" : "people"}<span className="sr-only">. {LOW_CONFIDENCE_TEXT}</span>
    </Badge>
  );
}

export function FilterSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <div className="grid gap-1">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger size="sm" className="min-w-40" aria-label={label}><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All</SelectItem>
          {options.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}

const radarConfig = {
  person: { label: "Selected", color: "var(--chart-1)" },
  team: { label: "Team average", color: "var(--chart-2)" },
  org: { label: "All respondents", color: "var(--chart-4)" },
} satisfies ChartConfig;

export function PillarRadar({ series, title, pillars }: { series: { key: keyof typeof radarConfig; scores: PillarScores }[]; title: string; pillars: PillarId[] }) {
  const shown = PILLARS.filter((p) => pillars.includes(p.id));
  if (shown.length < 3) return null;
  const data = shown.map((p) => {
    const row: Record<string, string | number> = { pillar: p.short };
    for (const s of series) row[s.key] = s.scores[p.id] ?? 0;
    return row;
  });
  return (
    <figure className="space-y-2">
      <figcaption className="text-sm font-medium">{title}</figcaption>
      <ChartContainer config={radarConfig} className="mx-auto aspect-square max-h-80" aria-hidden="true">
        <RadarChart data={data} outerRadius="72%" accessibilityLayer={false}>
          <PolarGrid />
          <PolarAngleAxis dataKey="pillar" tick={{ fill: "var(--foreground)", fontSize: 11 }} />
          <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
          <ChartTooltip content={<ChartTooltipContent />} />
          {series.map((s, i) => (
            <Radar key={s.key} dataKey={s.key} stroke={`var(--color-${s.key})`} fill={`var(--color-${s.key})`} fillOpacity={i === 0 ? 0.3 : 0.06} strokeWidth={2} />
          ))}
          {series.length > 1 && <ChartLegend content={<ChartLegendContent />} />}
        </RadarChart>
      </ChartContainer>
      <table className="sr-only">
        <caption>{title}, scores 0 to 100</caption>
        <thead>
          <tr><th scope="col">Perspective</th>{series.map((s) => <th key={s.key} scope="col">{radarConfig[s.key].label}</th>)}</tr>
        </thead>
        <tbody>
          {shown.map((p) => (
            <tr key={p.id}><th scope="row">{p.label}</th>{series.map((s) => <td key={s.key}>{s.scores[p.id] ?? "No answer"}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export function FileButton({ label, accept, multiple, icon: Icon, variant = "default", onFiles }: {
  label: string; accept: string; multiple?: boolean; icon: LucideIcon; variant?: "default" | "outline"; onFiles: (files: File[]) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <input ref={ref} type="file" accept={accept} multiple={multiple} className="sr-only" tabIndex={-1} aria-hidden="true"
        onChange={(e) => { const list = e.target.files ? [...e.target.files] : []; if (list.length) onFiles(list); e.target.value = ""; }} />
      <Button type="button" variant={variant} onClick={() => ref.current?.click()}><Icon aria-hidden="true" />{label}</Button>
    </>
  );
}

export function StorageNote() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground"><Info className="size-4" aria-hidden="true" />Kept in this tab only</Button>
      </PopoverTrigger>
      <PopoverContent className="max-w-xs text-sm">
        Responses and usage-metric summaries stay in this browser tab only. Nothing is uploaded, and they are gone when you close the tab: save a team pack to keep them. Your settings are remembered in this browser until you choose "Forget me on this device" in Settings.
      </PopoverContent>
    </Popover>
  );
}

/** Expandable "How this is calculated" panel shown under each chart or score. */
export function HowCalculated({ children, label = "How this is calculated" }: { children: ReactNode; label?: string }) {
  return (
    <Collapsible className="mt-3 border-t pt-2">
      <CollapsibleTrigger asChild>
        <Button variant="ghost" size="sm" className="group -ml-2 gap-1.5 text-muted-foreground">
          <ChevronDown className="size-4 transition-transform group-data-[state=open]:rotate-180" aria-hidden="true" />{label}
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-1.5 pt-1 text-sm [&_li]:ml-4 [&_li]:list-disc">
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
}
