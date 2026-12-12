import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatBytes, type FileEntry, type FileOutcome } from "@/data/file-history";
import { cn } from "@/lib/utils";

/** How many files show before "Show all". */
const SHOWN = 5;

const OUTCOME: Record<FileOutcome, { label: string; className: string }> = {
  loaded: { label: "Loaded", className: "" },
  partly: { label: "Partly loaded", className: "border-amber-700 text-amber-900 dark:text-amber-200" },
  "not-loaded": { label: "Not loaded", className: "border-red-700 text-red-800 dark:text-red-300" },
};

/** "Files loaded in this tab": which files are already in, newest first (ADR-0022: memory only). */
export function FileHistory({ files, onClear }: { files: readonly FileEntry[]; onClear: () => void }) {
  const [all, setAll] = useState(false);
  // After "Clear this list", the next files start folded again.
  if (!files.length) { if (all) setAll(false); return null; }
  const shown = all ? files : files.slice(0, SHOWN);
  return (
    <section aria-labelledby="files-h" className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="files-h" className="font-semibold">Files loaded in this tab <span className="font-normal text-muted-foreground tabular-nums">({files.length})</span></h2>
        <Button variant="ghost" size="sm" onClick={onClear}>Clear this list</Button>
      </div>
      <p className="max-w-prose text-xs text-muted-foreground">Newest first. Only this tab keeps the list, and it is gone when you close the tab. Clearing it, or deleting a profile, removes nothing else.</p>
      <ul className="divide-y rounded-lg border bg-card" data-testid="file-history">
        {shown.map((f) => {
          const o = OUTCOME[f.outcome];
          return (
            <li key={f.id} className="flex flex-col gap-1 p-3 text-sm sm:flex-row sm:items-start sm:justify-between sm:gap-4">
              <div className="min-w-0">
                <p className="font-medium break-all">{f.name}</p>
                <p className="text-muted-foreground">{f.detail}</p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2 text-xs text-muted-foreground sm:justify-end">
                <Badge variant="outline" className={cn(o.className)}>{o.label}</Badge>
                {f.from === "split" && <span>Split per team</span>}
                <span className="tabular-nums">{formatBytes(f.bytes)}</span>
                <time dateTime={f.at} className="tabular-nums">{new Date(f.at).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}</time>
              </div>
            </li>
          );
        })}
      </ul>
      {files.length > SHOWN && (
        <Button variant="outline" size="sm" aria-expanded={all} onClick={() => setAll((a) => !a)}>
          {all ? "Show the newest 5" : `Show all ${files.length}`}
        </Button>
      )}
    </section>
  );
}
