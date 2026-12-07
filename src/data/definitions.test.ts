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
