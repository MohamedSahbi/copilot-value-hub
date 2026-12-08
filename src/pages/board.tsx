import { useEffect } from "react";
import { Link } from "react-router-dom";
import { BookOpen, FolderOpen, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { boardById, type BoardId } from "@/data/boards";
import { countPage } from "@/lib/stats";

/**
 * A board's own route (ADR-0037). Until its step ships it says what it will show, which numbers are behind it, and
 * where today's views already help. Every board links to Reference, Files and data, and Settings.
 */
export function BoardPage({ id }: { id: BoardId }) {
  const b = boardById(id);
  useEffect(() => { countPage(id); }, [id]);
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 px-4 py-8 sm:px-6">
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">{b.audience}</p>
        <h1 tabIndex={-1} className="text-2xl font-semibold tracking-tight outline-none">{b.question}</h1>
        <p className="text-muted-foreground">{b.opensOn}</p>
      </div>

      <section aria-labelledby="board-soon-h" className="space-y-4 rounded-lg border bg-muted/40 p-5">
        <h2 id="board-soon-h" className="text-lg font-semibold tracking-tight">This board is being built</h2>
        <p className="text-sm">It will open on these numbers:</p>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {b.tiles.map((t) => <li key={t}>{t}</li>)}
        </ul>
        <p className="text-sm">
          How each is calculated:{" "}
          {b.kpis.map((k, i) => (
            <span key={k}>
              {i > 0 && ", "}
              <Link to={{ pathname: "/reference", search: `?kpi=${k}` }} className="underline underline-offset-4 hover:text-foreground">{k}</Link>
            </span>
          ))}
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button asChild><Link to="/explore" state={{ tab: b.meanwhile.tab }}>{b.meanwhile.label}</Link></Button>
          <p className="text-sm text-muted-foreground">Today's views already answer part of this question.</p>
        </div>
      </section>

      <nav aria-label="More" className="flex flex-wrap gap-3">
        <Button variant="outline" asChild><Link to="/reference"><BookOpen aria-hidden="true" />Reference</Link></Button>
        <Button variant="outline" asChild><Link to="/explore" state={{ tab: "data" }}><FolderOpen aria-hidden="true" />Files and data</Link></Button>
        <Button variant="outline" asChild><Link to="/explore" state={{ tab: "settings" }}><Settings aria-hidden="true" />Settings</Link></Button>
        <Button variant="ghost" asChild><Link to="/">Ask another question</Link></Button>
      </nav>
    </div>
  );
}
