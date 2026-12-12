// Paging and search for the long tables on Files & data (B5c, Mohamed 10 Dec): 10 rows a page, or 20.

export const PAGE_SIZES = [10, 20] as const;
export type PageSize = (typeof PAGE_SIZES)[number];

/** Rows whose text holds every word of the search, ignoring capitals and accents. Empty search: every row. */
export function search<T>(rows: readonly T[], query: string, text: (row: T) => readonly (string | undefined)[]): T[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [...rows];
  return rows.filter((r) => {
    const hay = fold(text(r).filter(Boolean).join(" "));
    return words.every((w) => hay.includes(w));
  });
}

function fold(s: string): string {
  return s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

export interface Page<T> {
  rows: T[];
  /** 0-based page shown, kept inside the pages there are. */
  page: number;
  pages: number;
  /** 1-based first and last row shown, 0 when there are none. */
  from: number;
  to: number;
  total: number;
}

/** One page of rows. A page past the end (after a search or a removal) shows the last page instead. */
export function pageOf<T>(rows: readonly T[], page: number, size: number): Page<T> {
  const total = rows.length;
  const pages = Math.max(1, Math.ceil(total / size));
  const p = Math.min(Math.max(0, Math.trunc(page) || 0), pages - 1);
  const start = p * size;
  const shown = rows.slice(start, start + size);
  return { rows: shown, page: p, pages, from: shown.length ? start + 1 : 0, to: start + shown.length, total };
}
