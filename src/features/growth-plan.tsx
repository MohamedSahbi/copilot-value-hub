import { useEffect, useState } from "react";
import { Check, ExternalLink, RotateCcw, Sprout, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LiveStatus } from "@/components/live-status";
import { cn } from "@/lib/utils";
import { PILLARS, QUESTIONS, lowContext, type PillarId, type PillarScores, type Response } from "@/data/assessment";
import { CATALOG_REVIEWED, CATALOG_VERSION, CHANGELOG_URL, REVIEW_DAYS, TIPS, docsUrl, growthPlan, needsReview, type FeatureStatus } from "@/data/tips";
import { HowCalculated } from "@/features/shared";

const KEY = "cvh:tip-status";
type Mark = "done" | "skip";
type Store = Record<string, Record<string, Mark>>;

function readMarks(): { data: Store; ok: boolean } {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { data: {}, ok: true };
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? { data: parsed.marks ?? parsed, ok: true } : { data: {}, ok: false };
  } catch {
    return { data: {}, ok: false };
  }
}

function useMarks(personId: string) {
  const [store, setStore] = useState<Store>(() => readMarks().data);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const on = (e: StorageEvent) => { if (e.key === KEY) setStore(readMarks().data); };
    window.addEventListener("storage", on);
    return () => window.removeEventListener("storage", on);
  }, []);
  const set = (tipId: string, mark: Mark | null) => {
    const fresh = readMarks();
    const base = fresh.ok ? fresh.data : store;
    const mine = { ...(base[personId] ?? {}) };
    if (mark) mine[tipId] = mark; else delete mine[tipId];
    const next = { ...base, [personId]: mine };
    setStore(next);
    if (!fresh.ok) { setFailed(true); return; }
    try { localStorage.setItem(KEY, JSON.stringify({ v: 1, marks: next })); setFailed(false); } catch { setFailed(true); }
  };
  return { marks: store[personId] ?? {}, set, failed };
}

const STATUS_TONE: Record<FeatureStatus, string> = {
  GA: "border-green-700 text-green-900 dark:text-green-200",
  Preview: "border-amber-700 text-amber-900 dark:text-amber-200",
  New: "border-sky-700 text-sky-900 dark:text-sky-200",
  Practice: "border-border text-foreground",
};
const STATUS_LABEL: Record<FeatureStatus, string> = { GA: "Generally available", Preview: "Preview", New: "New: check it's enabled for you", Practice: "Practice" };

export function GrowthPlan({ r, scores, pillars }: { r: Response; scores: PillarScores; pillars: PillarId[] }) {
  const { marks, set, failed } = useMarks(r.id);
  const [status, setStatus] = useState("");
  const marked = new Set(Object.keys(marks));
  const plan = growthPlan(r, scores, pillars, marked);
  const goals = (r.answers.goals as string[] | undefined) ?? [];
  const goalLabels = QUESTIONS.find((q) => q.id === "goals")!.options!.filter((o) => goals.includes(o.value)).map((o) => o.label);
  const timeLabel = QUESTIONS.find((q) => q.id === "ptime")!.options!.find((o) => o.value === r.answers.ptime)?.label;
  const doneTips = TIPS.filter((t) => marks[t.id] === "done");
  const skipped = TIPS.filter((t) => marks[t.id] === "skip");
  const mark = (id: string, title: string, m: Mark | null) => { set(id, m); setStatus(m === "done" ? `${title} marked done.` : m === "skip" ? `${title} hidden.` : `${title} back in your plan.`); };

  return (
    <section aria-labelledby="gp-h" className="rounded-lg border bg-card p-4">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="gp-h" className="flex items-center gap-2 font-semibold"><Sprout className="size-4 text-primary" aria-hidden="true" />Your growth plan</h2>
        <p className="text-sm text-muted-foreground">
          {goalLabels.length ? <>Goals: <span className="text-foreground">{goalLabels.join(", ")}</span></> : "No goals picked"}
          {timeLabel && <> · {timeLabel} a week</>}
        </p>
      </div>
      {failed && <p role="alert" className="mb-3 rounded-md border border-amber-700 p-2 text-sm">Your latest change couldn't be saved in this browser. Keep this page open to keep it.</p>}
      {lowContext(r) && <p className="mb-3 rounded-md border p-2 text-sm">Light or atypical month: one step is enough for now.</p>}

      {plan.length === 0 ? (
        <p className="text-sm">Nothing new to suggest from your answers. Pick a goal in your next assessment, or bring back a hidden tip below.</p>
      ) : (
        <ol className="grid gap-4 lg:grid-cols-3">
          {plan.map(({ tip, goalMatch, fits }, i) => (
            <li key={tip.id} className="flex flex-col rounded-lg border p-4">
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-muted-foreground tabular-nums">Step {i + 1}</span>
                {goalMatch && <Badge variant="outline" className="border-primary text-foreground">Your goal</Badge>}
                <Badge variant="outline" className={STATUS_TONE[tip.status]}>{STATUS_LABEL[tip.status]}</Badge>
                {needsReview(tip) && <Badge variant="outline" className="border-red-700 text-red-900 dark:text-red-200">Needs review</Badge>}
              </div>
              <h3 className="font-medium">{tip.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{tip.why(r)}</p>
              <h4 className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Try this week · about {tip.minutes >= 60 ? `${tip.minutes / 60} h` : `${tip.minutes} min`}{!fits && " (more than your weekly time)"}</h4>
              <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm">{tip.steps.map((s) => <li key={s}>{s}</li>)}</ol>
              <p className="mt-3 text-sm"><span className="font-medium">You'll know it worked when:</span> {tip.check}</p>
              <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                <Button size="sm" onClick={() => mark(tip.id, tip.title, "done")}><Check aria-hidden="true" />Done</Button>
                <Button size="sm" variant="ghost" onClick={() => mark(tip.id, tip.title, "skip")}><X aria-hidden="true" />Not for me</Button>
                <a href={docsUrl(tip.learn.query)} target="_blank" rel="noopener noreferrer" className="ml-auto inline-flex items-center gap-1 text-sm text-primary underline-offset-4 hover:underline">
                  {tip.learn.label}<ExternalLink className="size-3.5" aria-hidden="true" /><span className="sr-only"> (GitHub Docs, opens in a new tab)</span>
                </a>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">Source: {tip.source} · reviewed {new Date(tip.reviewed).toLocaleDateString()}</p>
            </li>
          ))}
        </ol>
      )}

      {(doneTips.length > 0 || skipped.length > 0) && (
        <div className="mt-4 grid gap-3 border-t pt-3 text-sm md:grid-cols-2">
          {[["Done", doneTips], ["Hidden", skipped]].map(([label, list]) => (list as typeof TIPS).length > 0 && (
            <div key={label as string}>
              <h3 className="mb-1 font-medium">{label as string} ({(list as typeof TIPS).length})</h3>
              <ul className="space-y-1">
                {(list as typeof TIPS).map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-2">
                    <span className={cn(label === "Done" && "line-through decoration-1")}>{t.title}</span>
                    <Button size="sm" variant="ghost" onClick={() => mark(t.id, t.title, null)}><RotateCcw aria-hidden="true" />Undo</Button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      <HowCalculated label="How tips are picked and kept up to date">
        <ul className="space-y-1.5">
          <li>Each tip has a condition on your answers, for example "uses agent mode but never delegates to the coding agent". Only tips whose condition matches are shown.</li>
          <li>Tips for features you already use, and for perspectives switched off, are skipped.</li>
          <li>Order: your chosen goals first, then the perspectives where you score lowest ({PILLARS.filter((p) => pillars.includes(p.id)).length} on). Tips longer than your weekly practice time go last.</li>
          <li>Up to 3 steps; 1 in a light or atypical month. "Done" and "Not for me" are kept in this browser only.</li>
          <li>Tip catalogue {CATALOG_VERSION}, reviewed {new Date(CATALOG_REVIEWED).toLocaleDateString()} against the <a href={CHANGELOG_URL} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-4">GitHub Copilot changelog<span className="sr-only"> (opens in a new tab)</span></a>. A tip not reviewed for {REVIEW_DAYS} days shows "Needs review". Links open a GitHub Docs search so they don't break when pages move.</li>
        </ul>
      </HowCalculated>
      <LiveStatus>{status}</LiveStatus>
    </section>
  );
}
