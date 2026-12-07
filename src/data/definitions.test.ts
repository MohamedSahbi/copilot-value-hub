import { readFileSync } from "node:fs";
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
