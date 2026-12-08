import { describe, expect, it } from "vitest";
import doc from "../../docs/metric-definitions.md?raw";
import { forPeople, inline, kpiAnchor, parseCatalogue, plain, publicSection } from "@/data/kpi-catalogue";

const cat = parseCatalogue(doc);

describe("the KPI catalogue, read from metric-definitions.md Part 3 (ADR-0036)", () => {
  it("has the 28 KPIs, each once, in the document's order", () => {
    expect(cat.kpis).toHaveLength(28);
    expect(new Set(cat.kpis.map((k) => k.id)).size).toBe(28);
    const prefixes = cat.kpis.map((k) => k.id.split("-")[0]);
    expect([...new Set(prefixes)]).toEqual(["INV", "ADO", "DEP", "OUT", "OC", "EXP"]);
    expect(prefixes.filter((p) => p === "INV")).toHaveLength(6);
    expect(prefixes.filter((p) => p === "OC")).toHaveLength(6);
  });

  it("splits each row into its parts, word for word", () => {
    const out01 = cat.kpis.find((k) => k.id === "OUT-01")!;
    expect(out01.name).toBe("Merged PRs per active developer");
    expect(out01.question).toBe("is throughput rising?");
    expect(out01.formula).toContain("Σ prs_merged ÷ active people ÷ weeks");
    expect(out01.window).toBe("4-week rolling");
    expect(out01.minPeople).toBe("5 people");
    expect(out01.label).toBe("Measured");
    expect(out01.pairedWith).toBe("OUT-04, OC-03");
    expect(out01.evidence).toContain("Cui et al.");
    expect(out01.section).toBe("Output");
    expect(cat.kpis.find((k) => k.id === "INV-01")!.section).toBe("Investment");
    for (const k of cat.kpis) {
      expect(k.name, k.id).not.toBe("");
      expect(k.question, k.id).toMatch(/\?/);
      expect(k.formula, k.id).not.toBe("");
      expect(["Solid", "Measured", "Estimated"].some((l) => k.label.includes(l)), k.id).toBe(true);
      expect(doc).toContain(k.formula);
    }
  });

  it("keeps the other sections: how to read, break-even and ROI, and references", () => {
    const titles = cat.sections.map((s) => s.title);
    expect(titles[0]).toBe("How to read every KPI");
    expect(titles).toContain("Break-even and ROI range");
    expect(titles.at(-1)).toBe("References");
    const refs = cat.sections.at(-1)!.blocks.filter((b) => b.kind === "table");
    expect(refs.length).toBeGreaterThanOrEqual(2);
    const breakEven = cat.sections.find((s) => s.title === "Break-even and ROI range")!;
    expect(breakEven.blocks.some((b) => b.kind === "code" && b.text.includes("break-even = C ÷ (n × 4.33 × c)"))).toBe(true);
    expect(cat.intro.join(" ")).toContain("These are the only KPIs the boards");
    // Part 3 stops before "Out of this document".
    expect(titles).not.toContain("Out of this document");
  });

  it("fails loudly when Part 3 is missing", () => {
    expect(() => parseCatalogue("# Metric definitions\n\n## 1. Existing")).toThrow(/Part 3/);
  });

  it("splits a line into text, bold, code, https links and KPI IDs, and nothing else becomes a link", () => {
    const ids = new Set(["OUT-04"]);
    expect(inline("**Solid**: see `x` and [docs](https://example.org/a) next to OUT-04 and OC-03", ids)).toEqual([
      { kind: "strong", text: "Solid" },
      { kind: "text", text: ": see " },
      { kind: "code", text: "x" },
      { kind: "text", text: " and " },
      { kind: "link", text: "docs", href: "https://example.org/a" },
      { kind: "text", text: " next to " },
      { kind: "kpi", id: "OUT-04" },
      { kind: "text", text: " and OC-03" },
    ]);
    expect(inline("[x](javascript:alert(1))")).toEqual([{ kind: "text", text: "x)" }]);
    expect(inline("<img src=x onerror=alert(1)>")).toEqual([{ kind: "text", text: "<img src=x onerror=alert(1)>" }]);
    expect(plain("**Min people**: see `a`")).toBe("Min people: see a");
  });

  it("gives every KPI a stable in-page id", () => {
    expect(kpiAnchor("OUT-01")).toBe("kpi-out-01");
  });
});

describe("what the Reference page shows", () => {
  it("leaves out decision-record citations and sentences about the document itself", () => {
    expect(forPeople("One scale for every tool (ADR-0043); vendor phases beside it.")).toBe("One scale for every tool; vendor phases beside it.");
    expect(forPeople("Hides a team (ADR-0044: 5 by default, a Circle can lower it).")).toBe("Hides a team (5 by default, a Circle can lower it).");
    expect(forPeople("ROI comes second. Both are already built (Part 2); ADR-0036 settles it.")).toBe("ROI comes second.");
  });
  it("keeps every KPI and no ADR, Part or decision numbers in any other section", () => {
    const shown = cat.sections.map(publicSection);
    const text = JSON.stringify(shown.map((s) => s.blocks.filter((b) => !(b.kind === "table" && b.head[0] === "ID"))));
    expect(text).not.toMatch(/ADR-\d{4}|\bPart [12]\b|decision \d+/);
    const kpiRows = shown.flatMap((s) => s.blocks).filter((b) => b.kind === "table" && b.head[0] === "ID");
    expect(kpiRows.flatMap((b) => (b.kind === "table" ? b.rows : []))).toHaveLength(28);
    // The formulas stay.
    expect(text).toContain("break-even = C ÷ (n × 4.33 × c)");
  });
});
