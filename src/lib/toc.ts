// The sections listed in "On this page": every h2 and h3 with an id in the open tab, in page order.
// An h3 is listed under the h2 before it, indented. Long lists keep the h2 only, so the box stays short.

export interface TocEntry { id: string; text: string; sub?: true }
/** More entries than this and the h3 headings are left out. */
export const MAX_ENTRIES = 10;

export function tocEntries(panel: ParentNode | null): TocEntry[] {
  if (!panel) return [];
  const out: TocEntry[] = [];
  for (const h of panel.querySelectorAll<HTMLElement>("h2[id], h3[id]")) {
    const text = h.textContent?.trim() ?? "";
    // Headings that are only for screen readers stay out: the list names what can be seen.
    if (!text || h.closest(".sr-only") || out.some((e) => e.id === h.id)) continue;
    out.push(h.tagName === "H3" ? { id: h.id, text, sub: true } : { id: h.id, text });
  }
  return out.length > MAX_ENTRIES ? out.filter((e) => !e.sub) : out;
}

/** The section being read: the last one whose heading has scrolled above `offset` px, or the first. */
export function currentEntry(entries: TocEntry[], topOf: (id: string) => number | undefined, offset = 140): string {
  let cur = entries[0]?.id ?? "";
  for (const e of entries) {
    const t = topOf(e.id);
    if (t !== undefined && t <= offset) cur = e.id;
  }
  return cur;
}
