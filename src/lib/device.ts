// What this browser keeps (ADR-0022): only the handle and preferences, all under the `cvh:` prefix.
import { normalizeSettings, type HubSettings } from "@/data/assessment";

export const STORAGE_PREFIX = "cvh:";

/** The GitHub handle this browser remembers for its own user (ADR-0022). Empty when none. */
export const HANDLE_KEY = "cvh:handle";
export function readSavedHandle(storage?: Storage): string {
  try { return (storage ?? localStorage).getItem(HANDLE_KEY) ?? ""; } catch { return ""; }
}
export function saveHandle(h: string, storage?: Storage): void {
  try { if (h) (storage ?? localStorage).setItem(HANDLE_KEY, h); } catch { /* the handle is a convenience only */ }
}

/** The lead typed their own handle in Circle setup: remember it for the Self-assessment too, unless this browser already has one. */
export function rememberLeadHandle(h: string, storage?: Storage): void {
  if (h && !readSavedHandle(storage)) saveHandle(h, storage);
}

/** Removes every `cvh:` key from this browser's local storage. Returns how many were removed. */
export function forgetThisDevice(storage: Storage = localStorage): number {
  try {
    const keys: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (k?.startsWith(STORAGE_PREFIX)) keys.push(k);
    }
    keys.forEach((k) => storage.removeItem(k));
    return keys.length;
  } catch {
    return 0;
  }
}

/** The Circle settings are preferences, not anyone's answers, so this browser may keep them (ADR-0022). */
export const SETTINGS_KEY = "cvh:settings";

export function readSavedSettings(storage: Storage = localStorage): HubSettings | null {
  try {
    const raw = storage.getItem(SETTINGS_KEY);
    return raw ? normalizeSettings(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

/** The list of direct reports names people, so it is never saved here (ADR-0033): it travels in the team pack. */
export function saveSettings(s: HubSettings, storage: Storage = localStorage): void {
  try { storage.setItem(SETTINGS_KEY, JSON.stringify({ ...s, members: [] })); } catch { /* kept for this tab only */ }
}
