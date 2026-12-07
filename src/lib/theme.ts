// Light, dark or the system setting. A preference, so this browser may keep it (ADR-0022); "Forget me" clears it
// with every other `cvh:` key. The styles (index.css) follow the system unless <html> has `light` or `dark`.

export const THEMES = ["system", "light", "dark"] as const;
export type Theme = (typeof THEMES)[number];
export const THEME_KEY = "cvh:theme";

export function isTheme(x: unknown): x is Theme {
  return (THEMES as readonly unknown[]).includes(x);
}

export function readTheme(storage?: Storage): Theme {
  try {
    const t = (storage ?? localStorage).getItem(THEME_KEY);
    return isTheme(t) ? t : "system";
  } catch {
    return "system";
  }
}

/** Saves the choice. "system" is the default, so it removes the key instead. */
export function saveTheme(t: Theme, storage?: Storage): void {
  try {
    const s = storage ?? localStorage;
    if (t === "system") s.removeItem(THEME_KEY); else s.setItem(THEME_KEY, t);
  } catch { /* kept for this tab only */ }
}

const DARK_QUERY = "(prefers-color-scheme: dark)";
function systemDark(): boolean {
  try { return window.matchMedia(DARK_QUERY).matches; } catch { return false; }
}

/**
 * Sets `light` or `dark` on <html>. For "system" it sets `dark` when the OS is dark, so the `dark:` utilities
 * apply the same way whether dark was chosen here or comes from the OS.
 */
export function applyTheme(
  t: Theme,
  root: { classList: DOMTokenList; style: CSSStyleDeclaration } = document.documentElement,
  osDark: () => boolean = systemDark,
): void {
  const dark = t === "dark" || (t === "system" && osDark());
  root.classList.toggle("light", t === "light");
  root.classList.toggle("dark", dark);
  root.style.colorScheme = t === "system" ? "" : t;
}

/** Follows the OS when it switches between light and dark, while "System" is chosen. */
export function followSystemTheme(current: () => Theme): void {
  try { window.matchMedia(DARK_QUERY).addEventListener("change", () => { if (current() === "system") applyTheme("system"); }); } catch { /* no matchMedia */ }
}
