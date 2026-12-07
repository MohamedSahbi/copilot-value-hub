import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "@/data/assessment";
import { SETTINGS_KEY, forgetThisDevice, readSavedSettings, saveSettings } from "@/lib/device";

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

describe("settings remembered in this browser (ADR-0022, decision 54)", () => {
  it("saves and reads back the Circle settings, cleaned", () => {
    const s = memoryStorage({});
    saveSettings({ ...DEFAULT_SETTINGS, circleName: "Platform", minTeam: 3, enabled: { ...DEFAULT_SETTINGS.enabled, models: false } }, s);
    expect(readSavedSettings(s)).toMatchObject({ circleName: "Platform", minTeam: 3, enabled: { models: false } });
  });
  it("ignores broken or missing saved settings", () => {
    expect(readSavedSettings(memoryStorage({}))).toBeNull();
    expect(readSavedSettings(memoryStorage({ [SETTINGS_KEY]: "{oops" }))).toBeNull();
    expect(readSavedSettings(memoryStorage({ [SETTINGS_KEY]: JSON.stringify({ visibility: "everyone", minTeam: 7 }) }))).toMatchObject({ visibility: "team", minTeam: 1 });
  });
  it("forget me removes them", () => {
    const s = memoryStorage({});
    saveSettings(DEFAULT_SETTINGS, s);
    forgetThisDevice(s);
    expect(readSavedSettings(s)).toBeNull();
  });
});
