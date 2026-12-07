import type { ChartConfig } from "@/components/ui/chart";

/** Series of the pillar radar: kept apart from the drawing so the text table does not load recharts. */
export const RADAR_SERIES = {
  person: { label: "Selected", color: "var(--chart-1)" },
  team: { label: "Team average", color: "var(--chart-2)" },
  org: { label: "All respondents", color: "var(--chart-4)" },
} satisfies ChartConfig;

export type RadarKey = keyof typeof RADAR_SERIES;
