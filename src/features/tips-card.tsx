import { toast } from "sonner";
import { useEffect, useState } from "react";
import { Check, ExternalLink, X } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LiveStatus } from "@/components/live-status";
import type { TipMark } from "@/data/assessment";
import { takeLegacyMarks } from "@/data/legacy-tip-marks";
import {
  CATALOG_REVIEWED, CATALOG_VERSION, CHANGELOG_URL, REVIEW_DAYS, SOURCE_LABEL, TIPS, USAGE_WINDOW_DAYS, docsUrl, needsReview, pickTips, shownCount,
  type FeatureStatus, type PickedTip, type TipData,
} from "@/data/tips";
import { HowCalculated } from "@/features/shared";
import { track } from "@/lib/stats";

const STATUS_TONE: Record<FeatureStatus, string> = {
  GA: "border-green-700 text-green-900 dark:text-green-200",
  Preview: "border-amber-700 text-amber-900 dark:text-amber-200",
  New: "border-sky-700 text-sky-900 dark:text-sky-200",
  Practice: "border-border text-foreground",
};
const STATUS_LABEL: Record<FeatureStatus, string> = { GA: "Generally available", Preview: "Preview", New: "New: check it's enabled for you", Practice: "Practice" };
/** "11 Dec 2026": the same in every locale's order of day and month. */
const day = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const minutes = (m: number) => (m >= 60 ? `${m / 60} h` : `${m} min`);

/**
 * "Your tips" on `/me` (B5a PR 2, Mohamed's pick: layout A: a short checklist with the reason; a tip's steps open in a dialog, as in layout C).
 * Tips come from the 14 answers, "More questions" and your files (`src/data/tips.ts`); each row says which one picked
 * it. "Done" and "Not for me" are kept in your own profile file (`tipMarks`, ADR-0022): `onMarks` is set only there.
 */
export function TipsCard({ data, marks, profileId, onMarks, demo }: {
  data: TipData; marks: Readonly<Record<string, TipMark>>;
  /** Your own profile's id, to move ticks an older version kept in this browser into it. */
  profileId?: string;
  onMarks?: (marks: Record<string, TipMark>) => void; demo: boolean;
}) {
  const [status, setStatus] = useState("");
  const [all, setAll] = useState(false);
  const [showSkipped, setShowSkipped] = useState(false);
  // The tip whose steps are open in the dialog: rows stay short (Mohamed, 11 Dec).
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    if (!onMarks || !profileId) return;
    const legacy = takeLegacyMarks(profileId);
    if (Object.keys(legacy).length) {
      onMarks({ ...legacy, ...marks });
      // The browser no longer keeps them: say so, or they are lost when the tab closes.
      toast.info("Your earlier tip ticks moved into your profile. Download your profile file to keep them.", { duration: 10000 });
    }
    // Once per profile: the old ticks are removed from the browser as they are taken.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId, !!onMarks]);

  const picked = pickTips(data, new Set(Object.keys(marks)));
  const limit = shownCount(data.more);
  const shown = all ? picked : picked.slice(0, limit);
  const doneTips = TIPS.filter((t) => marks[t.id] === "done");
  const skipped = TIPS.filter((t) => marks[t.id] === "skip");
  const mark = (id: string, title: string, m: TipMark | null) => {
    if (!onMarks) return;
    const next = { ...marks };
    if (m) next[id] = m; else delete next[id];
    onMarks(next);
    if (m) track("tip-marked");
    if (open === id) setOpen(null);
    setStatus(m === "done" ? `${title} marked done.` : m === "skip" ? `${title} moved to Not for me.` : `${title} back in your tips.`);
  };
  const tick = (id: string, title: string, done: boolean) => onMarks
    ? <Checkbox className="mt-0.5" checked={done} aria-label={`Done: ${title}`} onCheckedChange={(v) => mark(id, title, v === true ? "done" : null)} />
    : <span aria-hidden="true" className="mt-0.5 size-4 shrink-0" />;

  return (
    <section aria-labelledby="me-tips-h" className="space-y-3 rounded-lg border p-4 sm:p-5">
      <div className="space-y-1">
        <h2 id="me-tips-h" className="text-base font-semibold">Your tips <span className="font-normal text-muted-foreground tabular-nums">({shown.length} of {picked.length})</span></h2>
        <p className="text-sm text-muted-foreground">
          Picked from your answers and your files. Ideas to try, not targets.{" "}
          {onMarks ? "Tick what you did; it stays in your profile file." : demo ? "The demo's ticks can't be changed." : "Make your profile file below to tick tips as done."}
        </p>
      </div>
      {limit === 1 && <p className="rounded-md border p-2 text-sm">Last month wasn't typical for you, so one tip is enough for now.</p>}
      {picked.length === 0 && (
        <p className="text-sm">Nothing new to suggest from your answers and files. Add your usage export or AI Fluency file in Your files for tips from your own data.</p>
      )}

      {(shown.length > 0 || doneTips.length > 0) && (
        <ul className="divide-y border-t">
          {shown.map(({ tip, reason }) => {
            return (
              <li key={tip.id} className="flex gap-3 py-3">
                {tick(tip.id, tip.title, false)}
                <div className="min-w-0 flex-1 space-y-1">
                  <h3 className="text-sm font-medium">{tip.title}</h3>
                  <p className="text-sm">
                    <Badge variant="outline" className="mr-1.5 rounded-sm align-baseline">{SOURCE_LABEL[reason.source]}</Badge>{reason.text}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <Button variant="link" size="sm" className="h-auto px-0" aria-haspopup="dialog" onClick={() => setOpen(tip.id)}>
                      How to try it · {minutes(tip.minutes)}<span className="sr-only">: {tip.title}</span>
                    </Button>
                    {onMarks && (
                      <Button variant="link" size="sm" className="h-auto px-0 text-muted-foreground" onClick={() => mark(tip.id, tip.title, "skip")}>
                        Not for me<span className="sr-only">: {tip.title}</span>
                      </Button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
          {doneTips.map((t) => (
            <li key={t.id} className="flex gap-3 py-3">
              {tick(t.id, t.title, true)}
              <div className="space-y-0.5">
                <h3 className="text-sm font-medium line-through decoration-1">{t.title}</h3>
                <p className="text-xs text-muted-foreground">Done{onMarks ? ": untick to bring it back." : "."}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        {picked.length > limit && (
          <Button variant="link" size="sm" className="h-auto px-0" aria-expanded={all} onClick={() => setAll((x) => !x)}>
            {all ? "Show fewer tips" : `Show ${picked.length - limit} more ${picked.length - limit === 1 ? "tip" : "tips"}`}
          </Button>
        )}
        {skipped.length > 0 && (
          <Button variant="link" size="sm" className="h-auto px-0 text-muted-foreground" aria-expanded={showSkipped} onClick={() => setShowSkipped((x) => !x)}>
            {skipped.length} not for you{showSkipped ? ": hide" : ": show"}
          </Button>
        )}
      </div>
      {showSkipped && skipped.length > 0 && (
        <ul className="space-y-1 text-sm">
          {skipped.map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-2">
              <span>{t.title}</span>
              {onMarks && <Button size="sm" variant="ghost" onClick={() => mark(t.id, t.title, null)}>Bring back<span className="sr-only">: {t.title}</span></Button>}
            </li>
          ))}
        </ul>
      )}

      <TipDialog pick={picked.find((p) => p.tip.id === open)} onClose={() => setOpen(null)}
        onMark={onMarks ? (m) => { const p = picked.find((x) => x.tip.id === open); if (p) mark(p.tip.id, p.tip.title, m); } : undefined} />

      <HowCalculated label="How tips are picked">
        <ul className="space-y-1.5">
          <li>Each tip has a rule on your data, for example "agent mode in your usage export, but no cloud agent". Only tips whose rule matches show, and each says which file or answer picked it.</li>
          <li>Your files come first: when your usage export can tell, your answer to the same question isn't used. Usage counts the latest {USAGE_WINDOW_DAYS} days in your rows.</li>
          <li>A tip that suits your result also shows when you answered one step higher ("Weekly" or "Often true"), so every result gets next steps.</li>
          <li>Order: tips that suit your result first, then tips that fit the learning time you gave in More questions. Three show; one when last month wasn't typical.</li>
          <li>Tip list {CATALOG_VERSION}, reviewed {day(CATALOG_REVIEWED)} against the <a href={CHANGELOG_URL} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-4">GitHub Copilot changelog<span className="sr-only"> (opens in a new tab)</span></a>. A tip not reviewed for {REVIEW_DAYS} days shows "Needs review". Links open a GitHub Docs search so they don't break when pages move.</li>
        </ul>
      </HowCalculated>
      <LiveStatus>{status}</LiveStatus>
    </section>
  );
}

/** One tip's steps, the check and where to learn more, with Done and Not for me on your own profile. */
function TipDialog({ pick, onClose, onMark }: { pick?: PickedTip; onClose: () => void; onMark?: (m: TipMark) => void }) {
  const tip = pick?.tip;
  return (
    <Dialog open={!!pick} onOpenChange={(o) => { if (!o) onClose(); }}>
      {pick && tip && (
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{tip.title}</DialogTitle>
            <DialogDescription>
              <Badge variant="outline" className="mr-1.5 rounded-sm align-baseline">{SOURCE_LABEL[pick.reason.source]}</Badge>{pick.reason.text}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Try this week · about {minutes(tip.minutes)}{!pick.fitsTime && " (more than your learning time)"}</h3>
              {tip.status !== "Practice" && <Badge variant="outline" className={STATUS_TONE[tip.status]}>{STATUS_LABEL[tip.status]}</Badge>}
              {needsReview(tip) && <Badge variant="outline" className="border-red-700 text-red-900 dark:text-red-200">Needs review</Badge>}
            </div>
            <ol className="list-decimal space-y-1 pl-5">{tip.steps.map((s) => <li key={s}>{s}</li>)}</ol>
            <p><span className="font-medium">You'll know it worked when:</span> {tip.check}</p>
            <p className="text-xs text-muted-foreground">
              <a href={docsUrl(tip.learn.query)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary underline underline-offset-4">
                {tip.learn.label}<ExternalLink className="size-3" aria-hidden="true" /><span className="sr-only"> (GitHub Docs search, opens in a new tab)</span>
              </a>{" "}· {tip.source}, reviewed {day(tip.reviewed)}
            </p>
          </div>
          <DialogFooter>
            {onMark ? (
              <>
                <Button variant="ghost" onClick={() => onMark("skip")}><X aria-hidden="true" />Not for me</Button>
                <Button onClick={() => onMark("done")}><Check aria-hidden="true" />Done</Button>
              </>
            ) : <Button variant="outline" onClick={onClose}>Close</Button>}
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  );
}
