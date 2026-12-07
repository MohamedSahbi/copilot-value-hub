import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DEF } from "@/data/definitions";
import { LOW_CONFIDENCE_BELOW } from "@/data/floors";
import { levelOf } from "@/data/assessment";

// ADR-0029: the app's panels and docs/metric-definitions.md use the same words.
const doc = readFileSync(new URL("../../docs/metric-definitions.md", import.meta.url), "utf8");

describe("metric definitions (ADR-0029)", () => {
  it.each(Object.entries(DEF))("%s is in docs/metric-definitions.md word for word", (_id, text) => {
    expect(doc).toContain(text);
  });
  it("every Part 1 row shown in the app is a panel sentence (the reverse check)", () => {
    const part1 = doc.slice(doc.indexOf("## 1."), doc.indexOf("## 2."));
    const sentences = new Set<string>(Object.values(DEF));
    const rows: string[] = [];
    // Tables whose header has "Definition (as shown in the app)": that column must be a DEF sentence.
    for (const table of part1.split(/\n(?=\| Metric )/).slice(1)) {
      const lines = table.split("\n").filter((l) => l.startsWith("|"));
      const col = lines[0].split("|").map((c) => c.trim()).indexOf("Definition (as shown in the app)");
      if (col < 0) continue;
      for (const line of lines.slice(2)) rows.push(line.split("|").map((c) => c.trim())[col]);
    }
    expect(rows.length).toBeGreaterThan(20);
    expect(rows.filter((r) => !sentences.has(r))).toEqual([]);
  });
  it("every panel sentence is used by a panel", () => {
    const dir = new URL("../features/", import.meta.url);
    const code = readdirSync(dir).filter((f) => f.endsWith(".tsx")).map((f) => readFileSync(new URL(f, dir), "utf8")).join("\n");
    expect(Object.keys(DEF).filter((k) => !new RegExp(`DEF\\.${k}\\b`).test(code))).toEqual([]);
  });
  it("the wording matches the code's numbers", () => {
    expect(DEF.lowConfidence).toContain(`under ${LOW_CONFIDENCE_BELOW} people`);
    expect([levelOf(39), levelOf(40), levelOf(59), levelOf(60), levelOf(79), levelOf(80)]).toEqual(["Needs support", "Developing", "Developing", "Good", "Good", "Great"]);
    expect(DEF.level).toContain("under 40 Needs support, 40–59 Developing, 60–79 Good, 80 and over Great");
  });
});

describe("model behaviour wording matches the code", () => {
  it("loyalist, explorer and Mixed use the thresholds the sentence names", async () => {
    const { modelStyleOf } = await import("@/data/fluency");
    expect(modelStyleOf(1.5, 50, 1)).toBe("Model loyalist"); // one model
    expect(modelStyleOf(1.2, 14, 7)).toBe("Model loyalist"); // under 15% switch and under 1.3 models
    expect(modelStyleOf(1.5, 10, 3)).toBe("Mixed"); // under 15% switch but 1.3 or more models
    expect(modelStyleOf(2, 40, 3)).toBe("Model explorer");
    expect(modelStyleOf(1.5, 20, 6)).toBe("Model explorer");
    expect(DEF.modelStyle).toContain("fewer than 15% of sessions switch and sessions use under 1.3 models on average");
    expect(DEF.modelStyle).toContain("40% or more of sessions switch or 6 or more models");
  });
});
