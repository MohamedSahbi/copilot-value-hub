import { describe, expect, it } from "vitest";
import { applyTheme, readTheme, saveTheme, THEME_KEY } from "@/lib/theme";

function memoryStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() { return m.size; }, clear: () => m.clear(), key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, String(v)), removeItem: (k) => void m.delete(k),
  };
}

describe("theme preference (ADR-0022)", () => {
  it("defaults to the system setting and keeps nothing for it", () => {
    const s = memoryStorage();
    expect(readTheme(s)).toBe("system");
    saveTheme("dark", s);
    expect(s.getItem(THEME_KEY)).toBe("dark");
    expect(readTheme(s)).toBe("dark");
    saveTheme("system", s);
    expect(s.length).toBe(0);
  });

  it("ignores anything else saved under the key", () => {
    const s = memoryStorage();
    s.setItem(THEME_KEY, "<script>");
    expect(readTheme(s)).toBe("system");
  });

  it("sets one class on <html>; for the system setting, dark only when the OS is dark", () => {
    const classes = new Set<string>();
    const root = {
      classList: { toggle: (c: string, on: boolean) => { if (on) classes.add(c); else classes.delete(c); return on; } } as unknown as DOMTokenList,
      style: { colorScheme: "" } as CSSStyleDeclaration,
    };
    const osLight = () => false;
    applyTheme("light", root, osLight);
    expect([...classes]).toEqual(["light"]);
    expect(root.style.colorScheme).toBe("light");
    applyTheme("dark", root, osLight);
    expect([...classes]).toEqual(["dark"]);
    applyTheme("system", root, osLight);
    expect([...classes]).toEqual([]);
    expect(root.style.colorScheme).toBe("");
    applyTheme("system", root, () => true);
    expect([...classes]).toEqual(["dark"]);
  });
});
