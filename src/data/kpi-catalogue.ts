// The Reference page reads the 28 KPIs straight from docs/metric-definitions.md Part 3 (ADR-0036), so the page and
// the document can never say different things. Only the small part of Markdown that Part 3 uses is read:
// headings, paragraphs, lists, code blocks and tables. Everything is shown as text, never as HTML (ADR-0028).

export type Block =
  | { kind: "para"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "code"; text: string }
  | { kind: "table"; head: string[]; rows: string[][] };

export interface CatalogueSection {
  id: string;
  title: string;
  blocks: Block[];
}

export interface Kpi {
  id: string;
  /** For example "Merged PRs per active developer". */
  name: string;
  /** For example "is throughput rising?". */
  question: string;
  formula: string;
  window: string;
  minPeople: string;
  label: string;
  pairedWith: string;
  evidence: string;
  /** The section it is listed under, for example "Output". */
  section: string;
}

export interface Catalogue {
  title: string;
  intro: string[];
  sections: CatalogueSection[];
  kpis: Kpi[];
}

/** KPI IDs as Part 3 writes them: INV-01, OC-06 and so on. */
export const KPI_ID = /\b(?:INV|ADO|DEP|OUT|OC|EXP)-\d{2}\b/g;

const PART3 = /^## 3\. .*$/m;

/** A stable in-page id for a heading or a KPI. */
export function slug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/** The in-page id of a KPI's entry on the Reference page. */
export function kpiAnchor(id: string): string {
  return `kpi-${slug(id)}`;
}

function cells(line: string): string[] {
  return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
}

function blocksOf(lines: string[]): Block[] {
  const out: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    if (line.startsWith("```")) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) body.push(lines[i++]);
      i++;
      out.push({ kind: "code", text: body.join("\n") });
    } else if (line.startsWith("|")) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].startsWith("|")) rows.push(cells(lines[i++]));
      const [head, , ...body] = rows;
      out.push({ kind: "table", head, rows: body });
    } else if (line.startsWith("- ")) {
      const items: string[] = [];
      while (i < lines.length && lines[i].startsWith("- ")) items.push(lines[i++].slice(2).trim());
      out.push({ kind: "list", items });
    } else {
      const para: string[] = [];
      while (i < lines.length && lines[i].trim() && !/^(```|\||- )/.test(lines[i])) para.push(lines[i++].trim());
      out.push({ kind: "para", text: para.join(" ") });
    }
  }
  return out;
}

function kpiOf(row: string[], section: string): Kpi | undefined {
  if (row.length !== 7) return undefined;
  const [id, nameAndQuestion, formula, windowAndMin, label, pairedWith, evidence] = row;
  if (!/^(INV|ADO|DEP|OUT|OC|EXP)-\d{2}$/.test(id)) return undefined;
  const cut = nameAndQuestion.indexOf(": ");
  const name = cut > 0 ? nameAndQuestion.slice(0, cut) : nameAndQuestion;
  const question = cut > 0 ? nameAndQuestion.slice(cut + 2) : "";
  const [window, ...min] = windowAndMin.split(" · ");
  return { id, name, question, formula, window: window.trim(), minPeople: min.join(" · ").trim(), label, pairedWith, evidence, section };
}

/** Reads Part 3 of metric-definitions.md. Throws when Part 3 is missing, so a broken document fails the build's tests. */
export function parseCatalogue(markdown: string): Catalogue {
  const start = markdown.search(PART3);
  if (start < 0) throw new Error("metric-definitions.md has no Part 3");
  const rest = markdown.slice(start);
  // Part 3 ends at the rule before "Out of this document", or at the next top-level part.
  const end = rest.slice(1).search(/^(---|## )/m);
  const part = (end < 0 ? rest : rest.slice(0, end + 1)).split("\n");
  const title = part[0].replace(/^## 3\.\s*/, "").trim();

  const intro: string[] = [];
  const sections: CatalogueSection[] = [];
  let current: { title: string; lines: string[] } | undefined;
  const introLines: string[] = [];
  const flush = () => { if (current) sections.push({ id: `ref-${slug(current.title)}`, title: current.title, blocks: blocksOf(current.lines) }); };
  for (const line of part.slice(1)) {
    if (line.startsWith("### ")) {
      flush();
      current = { title: line.slice(4).trim(), lines: [] };
    } else if (current) current.lines.push(line);
    else introLines.push(line);
  }
  flush();
  for (const b of blocksOf(introLines)) if (b.kind === "para") intro.push(b.text);

  const kpis: Kpi[] = [];
  for (const s of sections) {
    for (const b of s.blocks) {
      if (b.kind !== "table" || b.head[0] !== "ID") continue;
      for (const row of b.rows) {
        const k = kpiOf(row, s.title.replace(/\s*\(.*\)$/, ""));
        if (k) kpis.push(k);
      }
    }
  }
  return { title, intro, sections, kpis };
}

export type Inline =
  | { kind: "text"; text: string }
  | { kind: "strong"; text: string }
  | { kind: "code"; text: string }
  | { kind: "link"; text: string; href: string }
  | { kind: "kpi"; id: string };

const INLINE = /\*\*([^*]+)\*\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)|\b((?:INV|ADO|DEP|OUT|OC|EXP)-\d{2})\b/g;

/**
 * Splits a line of Part 3 into plain pieces: bold, code, links and KPI IDs. Only https links become links; anything
 * else stays text. `kpiIds` turns KPI IDs into in-page links when they are listed on the page.
 */
export function inline(text: string, kpiIds?: ReadonlySet<string>): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  const push = (t: string) => {
    if (!t) return;
    const prev = out.at(-1);
    if (prev?.kind === "text") prev.text += t;
    else out.push({ kind: "text", text: t });
  };
  for (const m of text.matchAll(INLINE)) {
    const at = m.index ?? 0;
    push(text.slice(last, at));
    last = at + m[0].length;
    if (m[1] !== undefined) out.push({ kind: "strong", text: m[1] });
    else if (m[2] !== undefined) out.push({ kind: "code", text: m[2] });
    else if (m[3] !== undefined) {
      if (/^https:\/\//.test(m[4])) out.push({ kind: "link", text: m[3], href: m[4] });
      else push(m[3]);
    } else if (m[5] !== undefined) {
      if (kpiIds?.has(m[5])) out.push({ kind: "kpi", id: m[5] });
      else push(m[5]);
    }
  }
  push(text.slice(last));
  return out;
}

/** The same line with its Markdown marks taken out, for search and for screen reader labels. */
export function plain(text: string): string {
  return inline(text).map((p) => (p.kind === "kpi" ? p.id : p.text)).join("");
}

// The document is written for the people who build the app too: it cites decision records and earlier parts.
// The Reference page leaves those out, so readers see plain words (Mohamed, 8 Dec: no internal words in the app).
const INTERNAL = /\bPart [12]\b|\bdecision \d+|\bstep [A-Z]\d\b/;

/** A line without its decision-record citations and without sentences about how the document itself is built. */
export function forPeople(text: string): string {
  const cleaned = text
    .replace(/\s*\((?:ADR-\d{4}(?:,\s*)?)+\)/g, "")
    .replace(/\(ADR-\d{4}: /g, "(");
  return cleaned.split(/(?<=[.!?])\s+/).filter((s) => !INTERNAL.test(s) && !/\bADR-\d{4}\b/.test(s)).join(" ").trim();
}

/** A section as the Reference page shows it: internal sentences and tables left out, the KPI tables kept whole. */
export function publicSection(s: CatalogueSection): CatalogueSection {
  const blocks: Block[] = [];
  for (const b of s.blocks) {
    if (b.kind === "para") {
      const text = forPeople(b.text);
      if (text) blocks.push({ kind: "para", text });
    } else if (b.kind === "list") {
      const items = b.items.map(forPeople).filter(Boolean);
      if (items.length) blocks.push({ kind: "list", items });
    } else if (b.kind === "table" && b.head[0] !== "ID") {
      if (![b.head, ...b.rows].flat().some((c) => INTERNAL.test(c))) blocks.push({ ...b, rows: b.rows.map((r) => r.map(forPeople)) });
    } else blocks.push(b);
  }
  return { ...s, blocks };
}
