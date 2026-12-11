import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseCatalogue } from "./kpi-catalogue";
import { KPI_NAMES, kpiName } from "./kpi-names";

const doc = readFileSync(new URL("../../docs/metric-definitions.md", import.meta.url), "utf8");

describe("KPI names on the cards", () => {
  it("match docs/metric-definitions.md Part 3, all 28", () => {
    const kpis = parseCatalogue(doc).kpis;
    expect(kpis).toHaveLength(28);
    expect(Object.fromEntries(kpis.map((k) => [k.id, k.name]))).toEqual(KPI_NAMES);
  });

  it("fall back to the code for an unknown KPI", () => {
    expect(kpiName("OUT-03")).toBe("Time to first review");
    expect(kpiName("XYZ-01")).toBe("XYZ-01");
  });
});
