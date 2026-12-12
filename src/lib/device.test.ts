import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "@/data/assessment";
import { SETTINGS_KEY, forgetThisDevice, readSavedHandle, readSavedSettings, rememberLeadHandle, saveSettings } from "@/lib/device";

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
    const s = memoryStorage({ "cvh:handle": "octo", "cvh:tip-status": "{}", "other:key": "x" });
    expect(forgetThisDevice(s)).toBe(2);
    expect(s.length).toBe(1);
    expect(s.getItem("other:key")).toBe("x");
  });
});

describe("settings remembered in this browser (ADR-0022, decision 54)", () => {
  it("saves and reads back the Circle settings, cleaned", () => {
    const s = memoryStorage({});
    saveSettings({ ...DEFAULT_SETTINGS, circleName: "Platform", minTeam: 3, ...{ enabled: { models: false } } }, s);
    // A section switched off before B5c is dropped: the switches are gone (ADR-0059).
    const back = readSavedSettings(s);
    expect(back).toMatchObject({ circleName: "Platform", minTeam: 3 });
    expect(back).not.toHaveProperty("enabled");
  });
  it("ignores broken or missing saved settings", () => {
    expect(readSavedSettings(memoryStorage({}))).toBeNull();
    expect(readSavedSettings(memoryStorage({ [SETTINGS_KEY]: "{oops" }))).toBeNull();
    expect(readSavedSettings(memoryStorage({ [SETTINGS_KEY]: JSON.stringify({ visibility: "everyone", minTeam: 7 }) }))).toMatchObject({ visibility: "team", minTeam: 5 });
  });
  it("forget me removes them", () => {
    const s = memoryStorage({});
    saveSettings(DEFAULT_SETTINGS, s);
    forgetThisDevice(s);
    expect(readSavedSettings(s)).toBeNull();
  });
});

describe("the list of direct reports is not remembered (ADR-0033)", () => {
  it("saves the lead and the count choice, but not the list", () => {
    const s = memoryStorage({});
    saveSettings({ ...DEFAULT_SETTINGS, lead: "lea", members: [{ handle: "ana" }, { handle: "bo", email: "bo@example.com" }], countLead: false }, s);
    const back = readSavedSettings(s)!;
    expect(back.lead).toBe("lea");
    expect(back.countLead).toBe(false);
    expect(back.members).toEqual([]);
    expect(s.getItem(SETTINGS_KEY)).not.toContain("ana");
  });
});

describe("the lead's handle and the Self-assessment handle (PR #20 review)", () => {
  it("remembers the lead's handle for the Self-assessment only when none is saved", () => {
    const empty = memoryStorage({});
    rememberLeadHandle("lee", empty);
    expect(readSavedHandle(empty)).toBe("lee");
    const own = memoryStorage({ "cvh:handle": "ana" });
    rememberLeadHandle("lee", own);
    expect(readSavedHandle(own)).toBe("ana");
    rememberLeadHandle("", empty);
    expect(readSavedHandle(empty)).toBe("lee");
  });
});
