// The short name of each of the 28 KPIs, as docs/metric-definitions.md Part 3 writes it (ADR-0036). Cards link to their
// definition by this name instead of the code (Q2, F11). Kept here so the boards don't load the whole document;
// `kpi-names.test.ts` checks that the two never differ.
export const KPI_NAMES: Readonly<Record<string, string>> = {
  "INV-01": "Total AI cost", "INV-02": "Cost per active developer", "INV-03": "Cost per merged PR", "INV-04": "Idle and overlapping seats",
  "INV-05": "AI credit consumption", "INV-06": "Spend forecast",
  "ADO-01": "Adoption funnel", "ADO-02": "Active days per person", "ADO-03": "Stale use",
  "DEP-01": "Phase distribution", "DEP-02": "Surface breadth", "DEP-03": "Context practices",
  "OUT-01": "Merged PRs per active developer", "OUT-02": "Agent-authored PR share", "OUT-03": "Time to first review", "OUT-04": "PR size",
  "OUT-05": "Review load",
  "OC-01": "Lead time", "OC-02": "Change failure rate", "OC-03": "Rework rate", "OC-04": "Time to fix", "OC-05": "Capacity for new work",
  "OC-06": "Value stories",
  "EXP-01": "Time saved", "EXP-02": "Safe to experiment", "EXP-03": "AI management time", "EXP-04": "Protected learning time",
  "EXP-05": "Reuse and community",
};

/** The KPI's name, or its code when the name is missing. */
export const kpiName = (id: string): string => KPI_NAMES[id] ?? id;
