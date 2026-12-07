import { describe, expect, it } from "vitest";
import { SAMPLE_RESPONSES, type Response } from "@/data/assessment";
import { EMPTY_COSTS } from "@/data/costs";
import { DEMO_PROFILE_ID, inDemo, isSample, nothingLoaded, withDemo, withoutDemo } from "@/data/demo";

const own: Response = { ...SAMPLE_RESPONSES[0], id: "mine-1", handle: "dev-ana-sample", name: "Ana" };

describe("demo", () => {
  it("is off until asked for, and on once the sample people are added", () => {
    expect(inDemo([])).toBe(false);
    expect(inDemo([own])).toBe(false);
    expect(inDemo(withDemo([]))).toBe(true);
  });

  it("adds every sample person once and keeps what the person added", () => {
    const once = withDemo([own]);
    expect(once).toHaveLength(SAMPLE_RESPONSES.length + 1);
    expect(withDemo(once)).toHaveLength(once.length);
    expect(once).toContain(own);
  });

  it("leaving takes out only the sample people", () => {
    expect(withoutDemo(withDemo([own]))).toEqual([own]);
    expect(withoutDemo(withDemo([]))).toEqual([]);
  });

  it("offers a sample profile that is part of the demo", () => {
    const r = SAMPLE_RESPONSES.find((x) => x.id === DEMO_PROFILE_ID);
    expect(r).toBeDefined();
    expect(isSample(r!)).toBe(true);
    expect(isSample(own)).toBe(false);
  });

  it("counts profiles, usage rows and typed costs as something loaded", () => {
    expect(nothingLoaded({ records: [], metrics: [], costs: EMPTY_COSTS })).toBe(true);
    expect(nothingLoaded({ records: [own], metrics: [], costs: EMPTY_COSTS })).toBe(false);
    expect(nothingLoaded({ records: [], metrics: [{}], costs: EMPTY_COSTS })).toBe(false);
  });
});
