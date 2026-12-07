// Minimal CSV read/write, replacing the unmaintained npm `xlsx` package (ADR-0026).

/** Escape one cell. Cells that a spreadsheet would run as a formula get a leading quote (ADR-0028). */
export function csvCell(value: unknown): string {
  let s = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

/** Rows of objects to CSV text; columns come from the union of keys, in first-seen order. */
export function toCsv(rows: Record<string, unknown>[]): string {
  const cols: string[] = [];
  for (const r of rows) for (const k of Object.keys(r)) if (!cols.includes(k)) cols.push(k);
  return [cols.map(csvCell).join(","), ...rows.map((r) => cols.map((c) => csvCell(r[c])).join(","))].join("\r\n");
}

/**
 * Undo the guard `csvCell` adds, so "-2" written by the hub reads back as "-2".
 * It also applies to CSVs the hub did not write: a typed `'-foo` reads back as `-foo`. Accepted:
 * a spreadsheet hides that apostrophe too, so it is rarely meant as text.
 */
export function uncsvCell(s: string): string {
  return /^'[=+\-@\t\r]/.test(s) ? s.slice(1) : s;
}

/**
 * Parse RFC 4180 CSV into objects keyed by the header row. Values stay strings.
 * A leading `'` before `= + - @`, tab or CR is removed: it is the formula guard that `csvCell` adds.
 */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
      } else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  const nonEmpty = rows.filter((r) => r.some((c) => c.trim() !== ""));
  if (!nonEmpty.length) return [];
  const [head, ...body] = nonEmpty;
  return body.map((r) => Object.fromEntries(head.map((h, i) => [uncsvCell(h.trim()), uncsvCell(r[i] ?? "")])));
}
