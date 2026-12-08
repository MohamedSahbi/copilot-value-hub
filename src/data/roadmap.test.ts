import { describe, expect, it } from "vitest";
import { ROADMAP, STAGE_LABELS } from "@/data/roadmap";

describe("ROADMAP", () => {
  // "Being built" may be empty between releases: the page then leaves it out.
  it("has something planned next and later, and short, unique titles", () => {
    for (const stage of Object.keys(STAGE_LABELS).filter((s) => s !== "now")) expect(ROADMAP.some((i) => i.stage === stage)).toBe(true);
    expect(new Set(ROADMAP.map((i) => i.title)).size).toBe(ROADMAP.length);
    for (const i of ROADMAP) {
      expect(i.title.length).toBeLessThanOrEqual(60);
      expect(i.detail.length).toBeLessThanOrEqual(200);
      expect(i.detail).toMatch(/\.$/);
    }
  });
});
