import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BookOpen, FolderOpen, PlayCircle, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { boardById, type BoardId } from "@/data/boards";
import { DEMO_PROFILE_ID, addDemo, nothingLoaded } from "@/data/demo";
import { useHub } from "@/features/hub-context";
import { countPage, track } from "@/lib/stats";

/**
 * A board's own route (ADR-0037). Until its step ships it says what it will show, which numbers are behind it, and
 * where today's views already help. Every board links to Reference, Files and data, and Settings.
 */
export function BoardPage({ id }: { id: BoardId }) {
  const b = boardById(id);
  const { state, commit, setOwnIds } = useHub();
  const navigate = useNavigate();
  // A tab that needs data would open empty: then the board's own button says "Load your own files" and opens Files and data.
  // The demo is offered only on an empty page, so a real Circle never gets invented people mixed into its numbers.
  const blank = nothingLoaded(state);
  const empty = !!b.meanwhile.needsData && blank;
  const tryDemo = () => {
    commit(addDemo);
    track("demo-opened");
    // On "Where am I with AI?" the demo's sample profile stands in for yours, as "Open the sample profile" does.
    if (b.demoTab === "profile") setOwnIds((cur) => new Set(cur).add(DEMO_PROFILE_ID));
    navigate("/explore", { state: { tab: b.demoTab, profile: b.demoTab === "profile" ? DEMO_PROFILE_ID : undefined } });
  };
  const own = <Button asChild><Link to="/explore" state={{ tab: empty ? "data" : b.meanwhile.tab }}>{empty ? "Load your own files" : b.meanwhile.label}</Link></Button>;
  const demoButton = blank && <Button variant="secondary" onClick={tryDemo}><PlayCircle aria-hidden="true" />Try the demo</Button>;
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
          {/* Always the same order on every board: your own first step, then the demo (Mohamed, 8 Dec). */}
          {own}{demoButton}
          <p className="w-full text-sm text-muted-foreground">
            {empty ? "Nothing is loaded yet. " : "Today's views already answer part of this question. "}
            {blank && "The demo shows invented teams and people, so you can picture this board."}
          </p>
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
