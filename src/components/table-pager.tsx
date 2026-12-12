import { useState } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PAGE_SIZES, pageOf, search, type Page, type PageSize } from "@/lib/paging";

/** A searchable table, shown 10 rows at a time (or 20). `text`: what the search box looks in, per row. */
export function usePagedRows<T>(rows: readonly T[], text: (row: T) => readonly (string | undefined)[]) {
  const [query, setQuery] = useState("");
  const [size, setSize] = useState<PageSize>(10);
  const [page, setPage] = useState(0);
  const found = search(rows, query, text);
  const shown = pageOf(found, page, size);
  return {
    query, size, shown, all: rows.length,
    setQuery: (q: string) => { setQuery(q); setPage(0); },
    setSize: (s: PageSize) => { setSize(s); setPage(0); },
    setPage,
  };
}

/** The search box above a table. Its label is visible to screen readers and named in the placeholder. */
export function TableSearch({ id, label, placeholder, value, onChange }: { id: string; label: string; placeholder: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="relative max-w-xs">
      <Label htmlFor={id} className="sr-only">{label}</Label>
      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <Input id={id} type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="pl-8" autoComplete="off" />
    </div>
  );
}

/**
 * Under a table: which rows show, rows per page, and the previous and next page. `what` names the rows ("profiles").
 * A search that finds nothing says so, so an empty table is never a mystery.
 */
export function TablePager<T>({ id, shown, all, size, query, what, onPage, onSize }: {
  id: string; shown: Page<T>; all: number; size: PageSize; query: string; what: string; onPage: (p: number) => void; onSize: (s: PageSize) => void;
}) {
  // Short tables need neither the count nor the buttons.
  if (shown.total <= PAGE_SIZES[0] && !query) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
      <p aria-live="polite" className="tabular-nums">
        {!query ? `Showing ${shown.from}–${shown.to} of ${shown.total} ${what}`
          : shown.total === 0 ? `No ${what} match "${query}".`
          : `${shown.total} of ${all} ${what} match "${query}"${shown.pages > 1 ? `, showing ${shown.from}–${shown.to}` : ""}`}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Label htmlFor={`${id}-size`} className="text-xs font-normal text-muted-foreground">Rows per page</Label>
        <Select value={String(size)} onValueChange={(v) => onSize(Number(v) as PageSize)}>
          <SelectTrigger id={`${id}-size`} size="sm" className="w-20"><SelectValue /></SelectTrigger>
          <SelectContent>{PAGE_SIZES.map((n) => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}</SelectContent>
        </Select>
        <Button variant="outline" size="sm" disabled={shown.page === 0} onClick={() => onPage(shown.page - 1)}>
          <ChevronLeft aria-hidden="true" />Previous<span className="sr-only"> {what}</span>
        </Button>
        <Button variant="outline" size="sm" disabled={shown.page >= shown.pages - 1} onClick={() => onPage(shown.page + 1)}>
          Next<span className="sr-only"> {what}</span><ChevronRight aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
