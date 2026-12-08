import { Fragment, useEffect, useMemo, useRef, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import doc from "../../docs/metric-definitions.md?raw";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { inline, kpiAnchor, parseCatalogue, publicSection, type Block, type CatalogueSection, type Kpi } from "@/data/kpi-catalogue";
import { showPendingAnchor } from "@/lib/anchor";
import { countPage } from "@/lib/stats";
import { jumpTo } from "@/lib/utils";

// Read once at build time from the document that defines every KPI (ADR-0036): the page can't drift from it.
const CATALOGUE = parseCatalogue(doc);
const KPI_IDS: ReadonlySet<string> = new Set(CATALOGUE.kpis.map((k) => k.id));
const SECTIONS = CATALOGUE.sections.map(publicSection);

/** One line of the document as text, bold, code, links and KPI links. Never HTML (ADR-0028). */
function Rich({ text }: { text: string }) {
  return (
    <>
      {inline(text, KPI_IDS).map((p, i) => {
        switch (p.kind) {
          case "strong": return <strong key={i} className="font-semibold">{p.text}</strong>;
          case "code": return <code key={i} className="rounded-sm bg-muted px-1 py-0.5 font-mono text-[0.85em]">{p.text}</code>;
          case "link": return (
            <a key={i} href={p.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-foreground">
              {p.text}<span className="sr-only"> (opens in a new tab)</span>
            </a>
          );
          case "kpi": return <a key={i} href={`#${kpiAnchor(p.id)}`} onClick={jumpTo(kpiAnchor(p.id))} className="underline underline-offset-4 hover:text-foreground">{p.id}</a>;
          default: return <Fragment key={i}>{p.text}</Fragment>;
        }
      })}
    </>
  );
}

function BlockView({ block, label }: { block: Block; label: string }) {
  switch (block.kind) {
    case "para": return <p className="max-w-prose text-sm"><Rich text={block.text} /></p>;
    case "list": return <ul className="max-w-prose list-disc space-y-1.5 pl-5 text-sm">{block.items.map((t) => <li key={t}><Rich text={t} /></li>)}</ul>;
    case "code": return <pre className="overflow-x-auto rounded-md bg-muted px-4 py-3 font-mono text-sm">{block.text}</pre>;
    case "table": return (
      // Wide tables scroll on their own; the region can take focus so keyboard users can scroll it too.
      <div role="region" aria-label={label} tabIndex={0} className="overflow-x-auto rounded-md border focus-visible:outline-2 focus-visible:outline-ring">
        <Table>
          <TableHeader><TableRow>{block.head.map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
          <TableBody>
            {block.rows.map((r, i) => (
              <TableRow key={i}>{r.map((c, j) => <TableCell key={j} className="align-top whitespace-normal text-sm"><Rich text={c} /></TableCell>)}</TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  }
}

function Field({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[9rem_1fr] sm:gap-3">
      <dt className="text-sm font-medium text-muted-foreground">{term}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

function KpiCard({ k, selected }: { k: Kpi; selected: boolean }) {
  return (
    <article id={kpiAnchor(k.id)} tabIndex={-1} aria-labelledby={`${kpiAnchor(k.id)}-h`}
      className={`scroll-mt-20 space-y-3 rounded-lg border p-4 outline-none focus-visible:ring-2 focus-visible:ring-ring ${selected ? "border-primary" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 id={`${kpiAnchor(k.id)}-h`} className="font-semibold">
          <span className="font-mono text-sm text-muted-foreground">{k.id}</span> {k.name}
          {k.question && <span className="block text-sm font-normal text-muted-foreground">{k.question.charAt(0).toUpperCase() + k.question.slice(1)}</span>}
        </h3>
        <Badge variant="outline">{k.label}</Badge>
      </div>
      <dl className="space-y-2">
        <Field term="Formula"><Rich text={k.formula} /></Field>
        <Field term="Window">{k.window}</Field>
        {k.minPeople && <Field term="Minimum">{k.minPeople}</Field>}
        <Field term="Paired with"><Rich text={k.pairedWith} /></Field>
        <Field term="Evidence"><Rich text={k.evidence} /></Field>
      </dl>
    </article>
  );
}

function SectionView({ s, selected }: { s: CatalogueSection; selected?: string }) {
  return (
    <section aria-labelledby={s.id} className="space-y-4">
      <h2 id={s.id} tabIndex={-1} className="scroll-mt-20 text-lg font-semibold tracking-tight outline-none">{s.title}</h2>
      {s.blocks.map((b, i) => {
        if (b.kind === "table" && b.head[0] === "ID") {
          const kpis = CATALOGUE.kpis.filter((k) => b.rows.some((r) => r[0] === k.id));
          return <div key={i} className="space-y-3">{kpis.map((k) => <KpiCard key={k.id} k={k} selected={selected === k.id} />)}</div>;
        }
        return <BlockView key={i} block={b} label={`${s.title}, table ${i + 1}`} />;
      })}
    </section>
  );
}

/**
 * Reference: every KPI the boards may show, with its definition, formula, window, pair and evidence, read from
 * docs/metric-definitions.md Part 3 (ADR-0036). Boards link here with `?kpi=OUT-01` to open one entry.
 */
export function ReferencePage() {
  useEffect(() => { countPage("reference"); }, []);
  const { search } = useLocation();
  const selected = useMemo(() => {
    const id = new URLSearchParams(search).get("kpi") ?? "";
    return KPI_IDS.has(id) ? id : undefined;
  }, [search]);
  const done = useRef<string | undefined>(undefined);
  useEffect(() => {
    // A KPI asked for in the address, or an in-page anchor opened in a new tab.
    if (selected && done.current !== selected) {
      done.current = selected;
      const el = document.getElementById(kpiAnchor(selected));
      el?.scrollIntoView({ block: "start" });
      el?.focus({ preventScroll: true });
    } else showPendingAnchor((id) => id.startsWith("kpi-") || id.startsWith("ref-"));
  }, [selected]);
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 px-4 py-8 sm:px-6">
      <div className="space-y-2">
        <h1 tabIndex={-1} className="text-2xl font-semibold tracking-tight outline-none">Reference</h1>
        <p className="max-w-prose text-muted-foreground">
          The {CATALOGUE.kpis.length} numbers the boards show: what each answers, how it is calculated, and the research behind it.
          This page is built from the same document the app's code follows, so the two always match.{" "}
          <Link to="/" className="underline underline-offset-4 hover:text-foreground">Ask a question</Link>
        </p>
      </div>
      <nav aria-labelledby="ref-contents-h" className="space-y-2 rounded-lg border bg-muted/40 p-4">
        <h2 id="ref-contents-h" className="text-sm font-semibold">On this page</h2>
        <ul className="grid gap-1 text-sm sm:grid-cols-2">
          {SECTIONS.map((s) => (
            <li key={s.id}><a href={`#${s.id}`} onClick={jumpTo(s.id)} className="underline underline-offset-4 hover:text-foreground">{s.title}</a></li>
          ))}
        </ul>
      </nav>
      {SECTIONS.map((s) => <SectionView key={s.id} s={s} selected={selected} />)}
    </div>
  );
}
