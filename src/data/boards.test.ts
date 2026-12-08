import { describe, expect, it } from "vitest";
import doc from "../../docs/metric-definitions.md?raw";
import { BOARDS, EXPLORE_TABS } from "@/data/boards";
import { parseCatalogue } from "@/data/kpi-catalogue";

describe("the four boards (ADR-0037)", () => {
  const ids = new Set(parseCatalogue(doc).kpis.map((k) => k.id));
  it("has one board per route, in the order the first visit asks", () => {
    expect(BOARDS.map((b) => b.path)).toEqual(["/me", "/team", "/value", "/project"]);
  });
  it("links only KPIs that Reference lists", () => {
    for (const b of BOARDS) for (const k of b.kpis) expect(ids.has(k), `${b.id}: ${k}`).toBe(true);
  });
  it("points only to tabs today's views have", () => {
    for (const b of BOARDS) expect(EXPLORE_TABS).toContain(b.meanwhile.tab);
  });
});
