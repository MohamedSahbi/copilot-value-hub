// The pillar radar drawing, loaded on its own (see PillarRadar in shared.tsx). Hidden from screen readers:
// PillarRadar puts a table of the same scores next to it.
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart } from "recharts";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { RADAR_SERIES, type RadarKey } from "@/features/radar-series";

export default function RadarDrawing({ data, keys }: { data: Record<string, string | number>[]; keys: RadarKey[] }) {
  return (
    <ChartContainer config={RADAR_SERIES} className="mx-auto aspect-square max-h-80" aria-hidden="true">
      <RadarChart data={data} outerRadius="72%" accessibilityLayer={false}>
        <PolarGrid />
        <PolarAngleAxis dataKey="pillar" tick={{ fill: "var(--foreground)", fontSize: 11 }} />
        <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
        <ChartTooltip content={<ChartTooltipContent />} />
        {keys.map((k, i) => (
          <Radar key={k} dataKey={k} stroke={`var(--color-${k})`} fill={`var(--color-${k})`} fillOpacity={i === 0 ? 0.3 : 0.06} strokeWidth={2} />
        ))}
        {keys.length > 1 && <ChartLegend content={<ChartLegendContent />} />}
      </RadarChart>
    </ChartContainer>
  );
}
