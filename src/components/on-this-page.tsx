import { useEffect, useState, type RefObject } from "react";
import { ListTree } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { currentEntry, tocEntries, type TocEntry } from "@/lib/toc";

/** Fewer sections than this and the page is short enough to read without a list. */
const MIN_ENTRIES = 3;

function go(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  // Move focus too, so keyboard and screen reader users land where they asked to go.
  if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
  el.focus({ preventScroll: true });
}

function Links({ entries, current, onPick }: { entries: TocEntry[]; current: string; onPick?: () => void }) {
  return (
    <ul className="space-y-0.5 text-sm">
      {entries.map((e) => (
        <li key={e.id}>
          <button type="button" aria-current={e.id === current ? "location" : undefined} onClick={() => { go(e.id); onPick?.(); }}
            className={cn("w-full rounded-sm border-l-2 px-2 py-1 text-left hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              e.id === current ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground", e.sub && "pl-5 text-xs")}>
            {e.text}
          </button>
        </li>
      ))}
    </ul>
  );
}

/**
 * "On this page": the sections (h2 and h3 with an id) of the open tab. A small box in the right margin on very wide
 * screens, and a button in the bottom-right corner that opens the same list everywhere else.
 */
export function OnThisPage({ root, tab }: { root: RefObject<HTMLElement | null>; tab: string }) {
  const [entries, setEntries] = useState<TocEntry[]>([]);
  const [current, setCurrent] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const panel = () => el.querySelector<HTMLElement>('[role="tabpanel"][data-state="active"]');
    const read = () => setEntries((cur) => {
      const next = tocEntries(panel());
      return JSON.stringify(next) === JSON.stringify(cur) ? cur : next;
    });
    read();
    // Tabs load on first open and sections come and go with the data: read again when the panel changes.
    const obs = new MutationObserver(read);
    obs.observe(el, { childList: true, subtree: true });
    return () => obs.disconnect();
  }, [root, tab]);

  useEffect(() => {
    const onScroll = () => setCurrent(currentEntry(entries, (id) => document.getElementById(id)?.getBoundingClientRect().top));
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [entries]);

  if (entries.length < MIN_ENTRIES) return null;
  return (
    <>
      <nav aria-label="On this page" className="fixed top-28 right-4 z-30 hidden w-52 rounded-lg border bg-card/95 p-3 shadow-sm backdrop-blur min-[1700px]:block">
        <p className="mb-1.5 px-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">On this page</p>
        <Links entries={entries} current={current} />
      </nav>
      <div className="fixed right-4 bottom-4 z-30 min-[1700px]:hidden">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="shadow-md"><ListTree aria-hidden="true" />On this page</Button>
          </PopoverTrigger>
          <PopoverContent side="top" align="end" className="w-60 p-2">
            <nav aria-label="On this page">
              <Links entries={entries} current={current} onPick={() => setOpen(false)} />
            </nav>
          </PopoverContent>
        </Popover>
      </div>
    </>
  );
}
