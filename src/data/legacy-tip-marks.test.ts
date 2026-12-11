import { afterEach, describe, expect, it, vi } from "vitest";
import { LEGACY_TIP_KEY, takeLegacyMarks } from "@/data/legacy-tip-marks";

function stubStorage(init: Record<string, string>) {
  const data = new Map(Object.entries(init));
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => { data.set(k, v); },
    removeItem: (k: string) => { data.delete(k); },
  });
  return data;
}

afterEach(() => { vi.unstubAllGlobals(); });

describe("old tip ticks move from the browser into the profile (ADR-0022)", () => {
  it("takes one person's ticks, drops bad values and keeps the others' ticks", () => {
    const data = stubStorage({ [LEGACY_TIP_KEY]: JSON.stringify({ v: 1, marks: { a: { t1: "done", t2: "skip", t3: "x" }, b: { t1: "done" } } }) });
    expect(takeLegacyMarks("a")).toEqual({ t1: "done", t2: "skip" });
    expect(JSON.parse(data.get(LEGACY_TIP_KEY)!)).toEqual({ v: 1, marks: { b: { t1: "done" } } });
  });
  it("removes the key when the last person's ticks are taken", () => {
    const data = stubStorage({ [LEGACY_TIP_KEY]: JSON.stringify({ a: { t1: "done" } }) });
    expect(takeLegacyMarks("a")).toEqual({ t1: "done" });
    expect(data.has(LEGACY_TIP_KEY)).toBe(false);
  });
  it("returns nothing for unknown people or broken storage", () => {
    stubStorage({ [LEGACY_TIP_KEY]: "not json" });
    expect(takeLegacyMarks("a")).toEqual({});
  });
});
