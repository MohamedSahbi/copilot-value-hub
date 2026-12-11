// Tip ticks live in the developer's own profile file (ADR-0022). Older versions kept them in localStorage under this
// key: they are moved into the profile the first time it is opened on `/me`.
import type { TipMark } from "@/data/assessment";

export const LEGACY_TIP_KEY = "cvh:tip-status";
type Store = Record<string, Record<string, TipMark>>;

/** Takes the old localStorage ticks for one profile and removes them from the browser. */
export function takeLegacyMarks(personId: string): Record<string, TipMark> {
  try {
    const raw = localStorage.getItem(LEGACY_TIP_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    const store: Store = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed.marks ?? parsed) : {};
    const mine = store[personId];
    if (!mine) return {};
    delete store[personId];
    if (Object.keys(store).length) localStorage.setItem(LEGACY_TIP_KEY, JSON.stringify({ v: 1, marks: store }));
    else localStorage.removeItem(LEGACY_TIP_KEY);
    return Object.fromEntries(Object.entries(mine).filter(([, v]) => v === "done" || v === "skip"));
  } catch {
    return {};
  }
}
