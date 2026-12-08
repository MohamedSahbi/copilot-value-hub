import { useEffect } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, BookOpen, LayoutGrid, PlayCircle, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BOARDS } from "@/data/boards";
import { readInvite } from "@/data/circle";
import { addDemo } from "@/data/demo";
import { useHub } from "@/features/hub-context";
import { countPage, track } from "@/lib/stats";

/**
 * The first visit asks one question and opens a board for the answer (ADR-0037). What a board can show still
 * follows what is loaded (ADR-0002). An invite link opens today's views at the self-assessment, as before.
 */
export function FirstVisitPage() {
  const { search } = useLocation();
  const navigate = useNavigate();
  const { state, commit } = useHub();
  const invite = !!readInvite(search);
  useEffect(() => { if (!invite) countPage("first-visit"); }, [invite]);
  if (invite) return <Navigate to={{ pathname: "/explore", search }} replace />;
  const circleName = state.settings.circleName;
  const tryDemo = () => {
    commit(addDemo);
    track("demo-opened");
    navigate("/explore", { state: { tab: "board" } });
  };
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 px-4 py-10 sm:px-6">
      <div className="space-y-3 text-center">
        <h1 id="first-visit-h" tabIndex={-1} className="text-3xl font-semibold tracking-tight text-balance outline-none">Start with your question</h1>
        <p className="mx-auto max-w-2xl text-muted-foreground text-pretty">
          Four questions about AI at work. Pick yours and get a board that answers it. You can switch any time.
          {circleName && <> This browser is set up for the Circle <span className="font-medium text-foreground">{circleName}</span>.</>}
        </p>
      </div>

      <nav aria-labelledby="first-visit-h">
        <ul className="grid gap-4 sm:grid-cols-2">
          {BOARDS.map((b) => (
            <li key={b.id}>
              <Link to={b.path}
                className="group flex h-full flex-col gap-2 rounded-lg border p-5 transition-colors hover:border-primary hover:bg-accent/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                <span className="text-xs font-medium text-muted-foreground">{b.audience}</span>
                <span className="flex items-center justify-between gap-2 text-lg font-semibold">
                  {b.question}
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary motion-reduce:transition-none" aria-hidden="true" />
                </span>
                <span className="text-sm text-muted-foreground">{b.opensOn}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <section aria-labelledby="look-around-h" className="space-y-3 text-center">
        <h2 id="look-around-h" className="font-semibold">Not sure yet? Look around first</h2>
        <p className="mx-auto max-w-xl text-sm text-muted-foreground">
          The demo fills the page with invented teams and people, so you can see every view before you use your own data.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button variant="secondary" onClick={tryDemo}><PlayCircle aria-hidden="true" />Try the demo</Button>
          <Button variant="outline" asChild><Link to="/explore"><LayoutGrid aria-hidden="true" />Open every view</Link></Button>
          <Button variant="ghost" asChild><Link to="/reference"><BookOpen aria-hidden="true" />How each number is calculated</Link></Button>
        </div>
      </section>

      <p className="mx-auto flex max-w-xl items-start justify-center gap-2 text-sm text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span>Everything stays in this browser tab. Nothing you load is sent anywhere, and it is gone when you close the tab.</span>
      </p>
    </div>
  );
}
