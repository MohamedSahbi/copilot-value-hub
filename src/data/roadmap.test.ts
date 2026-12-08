import { describe, expect, it } from "vitest";
import { ROADMAP, STAGE_LABELS } from "@/data/roadmap";

describe("ROADMAP", () => {
  it("has something in every stage, and short, unique titles", () => {
    for (const stage of Object.keys(STAGE_LABELS)) expect(ROADMAP.some((i) => i.stage === stage)).toBe(true);
    expect(new Set(ROADMAP.map((i) => i.title)).size).toBe(ROADMAP.length);
    for (const i of ROADMAP) {
      expect(i.title.length).toBeLessThanOrEqual(60);
      expect(i.detail.length).toBeLessThanOrEqual(200);
      expect(i.detail).toMatch(/\.$/);
    }
  });
});
