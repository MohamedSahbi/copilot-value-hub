import { describe, expect, it } from "vitest";
import { forgetThisDevice } from "@/lib/device";

function memoryStorage(init: Record<string, string>): Storage {
  const data = new Map(Object.entries(init));
  return {
    get length() { return data.size; },
    key: (i) => [...data.keys()][i] ?? null,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => { data.set(k, v); },
    removeItem: (k) => { data.delete(k); },
    clear: () => data.clear(),
  };
}

describe("forget me on this device (ADR-0022)", () => {
  it("removes every cvh: key and leaves other sites' keys alone", () => {
    const s = memoryStorage({ "cvh:handle": "octo", "cvh:leader-check-seen": "1", "cvh:tip-status": "{}", "other:key": "x" });
    expect(forgetThisDevice(s)).toBe(3);
    expect(s.length).toBe(1);
    expect(s.getItem("other:key")).toBe("x");
  });
});
