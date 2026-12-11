// The parts of "Where am I with AI?" (`/me`, step B1): six quick questions, the result on two axes, the change since
// the result before, one or two tips, and keeping the result in your own profile file. Private to the person.
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowUp, ExternalLink, FileUp, FolderOpen, Minus, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  AXIS_MEANING, AXIS_NAME, CHECK_ITEMS, QUADRANTS, SCALE, SUGGESTED_GAP_DAYS, THRESHOLDS, daysBetween, tipParts,
  type Axis, type Change, type CheckItem, type CheckResult, type QuadrantId,
} from "@/data/self-check";
import { cn } from "@/lib/utils";
import { GOAL_TIPS, goalUntil, toolName, type MyPhases, type PhaseGoal } from "@/data/my-phase";
import { GITHUB_COPILOT } from "@/data/adapters/github-copilot";
import { PHASE_MEANING, PHASE_NAMES, type Phase } from "@/data/phases";
import { mergeFluency, type FluencySummary } from "@/data/fluency";
import { FluencyCommandTip, FluencyFileSummary } from "@/features/fluency-view";
import { FileButton } from "@/features/shared";
import { KitDownload } from "@/features/kit";

/** A day as people read it, for example "28 Nov 2026". */
export function readableDay(day: string): string {
  const t = Date.parse(`${day}T00:00:00Z`);
  return Number.isNaN(t) ? day : new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/** The questions, one radio group each. `onDone` gets every answer, 0 to 4, once all are answered. */
export function CheckQuestions({ items, title, intro, submitLabel, onDone, onCancel }: {
  items: readonly CheckItem[]; title: string; intro: string; submitLabel: string;
  onDone: (answers: Record<string, number>) => void; onCancel: () => void;
}) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [tried, setTried] = useState(false);
  const missing = items.filter((i) => answers[i.id] === undefined);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (missing.length) { setTried(true); document.getElementById(`q-${missing[0].id}-0`)?.focus(); return; }
    onDone(answers);
  };
  return (
    <form onSubmit={submit} aria-labelledby="me-q-h" className="space-y-5 rounded-lg border p-4 sm:p-5">
      <div className="space-y-1">
        <h2 id="me-q-h" className="text-base font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">{intro}</p>
      </div>
      <ol className="space-y-5">
        {items.map((q, n) => (
          <li key={q.id}>
            <fieldset className="space-y-2">
              <legend id={`q-${q.id}-label`} className="text-sm font-medium">
                <span className="text-muted-foreground tabular-nums">{n + 1}. </span>{q.text}
              </legend>
              <RadioGroup value={answers[q.id] === undefined ? "" : String(answers[q.id])} aria-labelledby={`q-${q.id}-label`}
                aria-invalid={tried && answers[q.id] === undefined ? true : undefined}
                onValueChange={(v) => setAnswers((cur) => ({ ...cur, [q.id]: Number(v) }))} className="grid grid-cols-2 gap-1 sm:grid-cols-5">
                {SCALE[q.axis].map((label, i) => (
                  <Label key={label} htmlFor={`q-${q.id}-${i}`} className="flex cursor-pointer items-center gap-2 rounded-md border p-2 text-xs font-normal has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-muted sm:flex-col sm:text-center">
                    <RadioGroupItem id={`q-${q.id}-${i}`} value={String(i)} />{label}
                  </Label>
                ))}
              </RadioGroup>
              {tried && answers[q.id] === undefined && <p className="text-xs text-red-800 dark:text-red-300">Pick one answer.</p>}
            </fieldset>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-3">
        <Button type="submit">{submitLabel}</Button>
        <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}

/** The four results on a two-by-two grid, with the person's own marked in words as well as colour. */
function QuadrantGrid({ current }: { current: QuadrantId }) {
  const cell = (id: QuadrantId) => (
    <div key={id} aria-current={id === current ? "true" : undefined}
      className={cn("min-h-20 rounded-md border bg-card p-2.5", id === current ? "border-2 border-primary bg-accent font-medium" : "text-muted-foreground")}>
      {QUADRANTS[id].name}{id === current && <span className="block font-normal text-foreground">You are here</span>}
    </div>
  );
  const axis = "text-muted-foreground";
  return (
    <figure className="space-y-1 text-sm">
      <p className={axis}>{AXIS_NAME.fundamentals}</p>
      <div className="grid grid-cols-[auto_1fr_1fr] items-stretch gap-1">
        <span className={cn(axis, "self-center pr-1")}>Strong</span>{cell("agentic")}{cell("lead")}
        <span className={cn(axis, "self-center pr-1")}>Developing</span>{cell("steps")}{cell("foundations")}
        <span /><span className={cn(axis, "text-center")}>Early</span><span className={cn(axis, "text-center")}>High</span>
      </div>
      <p className={cn(axis, "text-right")}>{AXIS_NAME.fluency}</p>
      <figcaption className="sr-only">Your result is {QUADRANTS[current].name}, one of four: {Object.values(QUADRANTS).map((q) => q.name).join(", ")}.</figcaption>
    </figure>
  );
}

/** An axis's level in words, for example "Collaborator stage · high (50 or more)". */
function axisLevel(axis: Axis, r: CheckResult): string {
  const score = axis === "fluency" ? r.fluency : r.fundamentals;
  if (score === null) return "No answers yet";
  if (axis === "fluency") return `${r.stage} stage · ${score >= THRESHOLDS.fluencyHigh ? `high (${THRESHOLDS.fluencyHigh} or more)` : `early (under ${THRESHOLDS.fluencyHigh})`}`;
  return score >= THRESHOLDS.fundamentalsStrong ? `strong (${THRESHOLDS.fundamentalsStrong} or more)` : `developing (under ${THRESHOLDS.fundamentalsStrong})`;
}

/** The latest result: where you are on the two axes, and how sure it is. */
export function ResultCard({ r, demo, firstNote, onSharpen, onAgain }: {
  r: CheckResult; demo: boolean;
  /** With only one result: what to do to see a change next time (no empty "Change since last time" card). */
  firstNote?: string;
  onSharpen?: () => void; onAgain?: () => void;
}) {
  if (!r.quadrant) return null;
  return (
    // The hero of the page (DESIGN.md, Layout): the one card with a wash fill, the answer in Headline size.
    <section aria-labelledby="me-result-h" className="space-y-5 rounded-lg border bg-muted/40 p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <h2 id="me-result-h" tabIndex={-1} className="text-base font-semibold outline-none">Your result</h2>
          <p className="text-sm text-muted-foreground">
            {demo ? "The demo's invented developer, " : "From your answers, "}{readableDay(r.date)}. Private to you: the app never shows these answers to your lead.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="outline" className="border-amber-700 text-amber-900 dark:text-amber-200">Estimated: your own view</Badge>
          {r.provisional && <Badge variant="outline">First result: {r.answered} of {CHECK_ITEMS.length} questions</Badge>}
        </div>
      </div>
      <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-start">
        <div className="space-y-4">
          <div className="space-y-1">
            <p className="text-2xl font-semibold tracking-tight">{r.quadrant.name}</p>
            <p className="text-sm">{r.quadrant.meaning}</p>
          </div>
          {/* Each score as a big number with its scale and level in words (decision 141). */}
          <div className="grid gap-3 sm:grid-cols-2">
            {(["fluency", "fundamentals"] as const).map((a) => {
              const score = a === "fluency" ? r.fluency : r.fundamentals;
              return (
                <div key={a} role="group" aria-label={AXIS_NAME[a]} className="space-y-1 rounded-md border bg-card p-3">
                  <p className="text-sm font-medium">{AXIS_NAME[a]}</p>
                  <p className="text-2xl font-semibold tabular-nums">{score ?? "–"}<span className="text-sm font-normal text-muted-foreground"> of 100</span></p>
                  <p className="text-sm">{axisLevel(a, r)}</p>
                  <p className="text-xs text-muted-foreground">{AXIS_MEANING[a]}</p>
                </div>
              );
            })}
          </div>
        </div>
        <div className="md:w-80"><QuadrantGrid current={r.quadrant.id} /></div>
      </div>
      {firstNote && <p className="text-sm">{firstNote}</p>}
      <Collapsible>
        <CollapsibleTrigger asChild><Button variant="ghost" size="sm" className="-ml-2">How this is calculated</Button></CollapsibleTrigger>
        <CollapsibleContent className="space-y-2 text-sm text-muted-foreground">
          <p>Each answer counts 0 (never, or rarely true) to 4 (daily, or always true). Each axis is the sum of its answers ÷ (4 × questions answered) × 100, rounded.</p>
          <p>Agentic fluency is high from {THRESHOLDS.fluencyHigh}; its stages are Skeptic (0–24), Explorer (25–49), Collaborator (50–74) and Strategist (75–100). Fundamentals are strong from {THRESHOLDS.fundamentalsStrong}. These are initial thresholds, not yet tested with developers, so read the result as a starting point.</p>
          <p>{r.provisional ? `This first result uses ${r.answered} of the ${CHECK_ITEMS.length} questions. Answer the other ${CHECK_ITEMS.length - r.answered} for a full result; the ones you answered are kept.` : `This result uses all ${CHECK_ITEMS.length} questions.`} It is your own view of the last two weeks, not a measure of skill, and it is never merged with your usage data.</p>
        </CollapsibleContent>
      </Collapsible>
      {!demo && (onSharpen || onAgain) && (
        <div className="flex flex-wrap gap-3">
          {onSharpen && <Button onClick={onSharpen}>Answer the other 8 questions</Button>}
          {onAgain && <Button variant={onSharpen ? "outline" : "default"} onClick={onAgain}>Answer again</Button>}
        </div>
      )}
    </section>
  );
}

function Delta({ n }: { n: number | null }) {
  if (n === null) return <span>no score to compare</span>;
  const Icon = n > 0 ? ArrowUp : n < 0 ? ArrowDown : Minus;
  return <span className="inline-flex items-center gap-1 tabular-nums"><Icon className="size-3.5" aria-hidden="true" />{n > 0 ? `up ${n}` : n < 0 ? `down ${-n}` : "no change"}</span>;
}

/** When you can answer again: one result a month, so results compare well (spec section 7). */
export function nextResultLine(latestDay: string, today: string): string {
  const gap = daysBetween(latestDay, today);
  return gap >= 0 && gap < SUGGESTED_GAP_DAYS ? `One result a month, so results compare well: you can answer again from ${readableDay(addDays(latestDay, SUGGESTED_GAP_DAYS))}.` : "It has been a month or more: a good time to answer again.";
}

/** What changed since the result before. Shown only once there are two results; before that the result card says how. */
export function ChangeCard({ change, latestDay, today, demo }: { change?: Change; latestDay: string; today: string; demo?: boolean }) {
  return (
    <section aria-labelledby="me-change-h" className="space-y-3 rounded-lg border p-4 sm:p-5">
      <div className="space-y-1">
        <h2 id="me-change-h" className="text-base font-semibold">Change since last time</h2>
        <p className="text-sm text-muted-foreground">Your latest result against the one before. Points are out of 100.</p>
      </div>
      {change ? (
        <>
          <p className="text-sm">Since {readableDay(change.before.date)} ({daysBetween(change.before.date, change.latest.date)} days earlier):</p>
          <ul className="space-y-1 text-sm">
            <li>{AXIS_NAME.fluency}: {change.before.fluency ?? "–"} to {change.latest.fluency ?? "–"}, <Delta n={change.fluency} /></li>
            <li>{AXIS_NAME.fundamentals}: {change.before.fundamentals ?? "–"} to {change.latest.fundamentals ?? "–"}, <Delta n={change.fundamentals} /></li>
            <li>Result: {change.before.quadrant?.name ?? "none"}{change.before.quadrant?.id === change.latest.quadrant?.id ? " (the same)" : ` to ${change.latest.quadrant?.name ?? "none"}`}</li>
          </ul>
          {(change.before.provisional !== change.latest.provisional) && <p className="text-xs text-muted-foreground">One of the two used only the six quick questions, so part of the change can come from the extra questions.</p>}
        </>
      ) : (
        <p className="text-sm">This is your first result. Keep it in your profile file below; next time, open the file here to see what changed.</p>
      )}
      {!demo && <p className="text-xs text-muted-foreground">{nextResultLine(latestDay, today)}</p>}
    </section>
  );
}

function addDays(day: string, n: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
}

/** One or two things to try next, for the result. */
export function TipsCard({ r }: { r: CheckResult }) {
  if (!r.quadrant) return null;
  return (
    <section aria-labelledby="me-tips-h" className="space-y-3 rounded-lg border p-4 sm:p-5">
      <div className="space-y-1">
        <h2 id="me-tips-h" className="text-base font-semibold">What to try next</h2>
        <p className="text-sm text-muted-foreground">For "{r.quadrant.name}". Ideas to try, not targets.</p>
      </div>
      {/* Each tip a small tile: its first sentence as the title, the rest below. */}
      <ul className="grid gap-3 sm:grid-cols-2">
        {r.quadrant.tips.map((t) => {
          const { title, body } = tipParts(t);
          return (
            <li key={t} className="space-y-1 rounded-md border bg-card p-3">
              <p className="text-sm font-medium">{title}</p>
              {body && <p className="text-sm text-muted-foreground">{body}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Without a profile of your own in this tab: what the profile file needs before it can be made. */
export function MakeProfileForm({ team: initialTeam, handle: initialHandle, askHandle = true, onMake }: {
  team: string; handle: string;
  /** False while a team's usage is loaded: a handle typed here would count as yours on `/me` (decision 175). */
  askHandle?: boolean;
  onMake: (p: { team: string; name: string; handle: string }) => void;
}) {
  const [team, setTeam] = useState(initialTeam);
  const [name, setName] = useState("");
  const [handle, setHandle] = useState(initialHandle);
  const [tried, setTried] = useState(false);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!team.trim()) { setTried(true); document.getElementById("me-team")?.focus(); return; }
    onMake({ team: team.trim(), name: name.trim(), handle: askHandle ? handle.trim().replace(/^@/, "") : "" });
  };
  return (
    <form onSubmit={submit} className="grid items-start gap-3 sm:grid-cols-3" aria-label="Make your profile file">
      <div className="grid gap-1">
        <Label htmlFor="me-team">Your team</Label>
        <Input id="me-team" value={team} maxLength={80} onChange={(e) => setTeam(e.target.value)} aria-invalid={tried && !team.trim() ? true : undefined} aria-describedby="me-team-help" />
        <p id="me-team-help" className={cn("text-xs", tried && !team.trim() ? "text-red-800 dark:text-red-300" : "text-muted-foreground")}>{tried && !team.trim() ? "Type your team's name." : "Needed for every profile file."}</p>
      </div>
      <div className="grid gap-1">
        <Label htmlFor="me-name">Name (optional)</Label>
        <Input id="me-name" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} />
      </div>
      {askHandle ? (
        <div className="grid gap-1">
          <Label htmlFor="me-handle">GitHub handle (optional)</Label>
          <Input id="me-handle" value={handle} maxLength={60} onChange={(e) => setHandle(e.target.value)} aria-describedby="me-handle-help" />
          <p id="me-handle-help" className="text-xs text-muted-foreground">Kept on this device, to know your file next time.</p>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">The usage loaded here has several people or IDs, so this file is made without a GitHub handle. Your phase needs a profile file that already has your handle or work email.</p>
      )}
      <div className="sm:col-span-3"><Button type="submit">Make my profile file</Button></div>
    </form>
  );
}

/** Why "Your phase" shows phases or not: phases, no ID of yours, a team's file with no profile of yours, no usage loaded, or no rows of yours. */
export type PhaseState = "phases" | "no-id" | "need-profile" | "no-usage" | "no-rows";

/** Your phase per tool, beside GitHub's own label (D-09: your own page only), the change, and your own credits. */
export function PhaseCard({ phases, state, demo, canType, onHandle, onLoad, usageFiles = [], onRemove, otherUsage }: {
  phases?: MyPhases; demo: boolean;
  /** Why there are no phases: no ID of yours known, a team's file with no profile of yours, no usage loaded, or no rows of yours. */
  state: PhaseState;
  /** A typed handle is allowed only with a usage file of one person, never with a team's file (PR #54 review). */
  canType: boolean;
  onHandle: (handle: string) => void;
  /** Reads a usage export here, on this page. */
  onLoad: (file: File) => void;
  /** The usage files loaded on this page, by name, each with its own Remove, like "Your AI Fluency file". */
  usageFiles?: readonly string[];
  onRemove?: (name: string) => void;
  /** Usage loaded in Files and data, not here: it is managed there. */
  otherUsage?: boolean;
}) {
  const [handle, setHandle] = useState("");
  const askHandle = canType && (state === "no-id" || state === "no-rows");
  return (
    <section aria-labelledby="me-phase-h" className="space-y-4 rounded-lg border p-4 sm:p-5">
      <div className="space-y-1">
        <h2 id="me-phase-h" className="text-base font-semibold">Your phase: how much work you hand to AI</h2>
        <p className="text-sm text-muted-foreground">From 0 Not engaged to 4 Orchestrate, across the tools in your usage files.</p>
      </div>
      {askHandle && (
        <form className="flex flex-wrap items-end gap-3" aria-label="Your GitHub handle" onSubmit={(e) => { e.preventDefault(); const h = handle.trim().replace(/^@/, ""); if (h) onHandle(h); }}>
          <div className="grid gap-1">
            <Label htmlFor="me-phase-handle">{state === "no-rows" ? "Another GitHub handle of yours" : "Your GitHub handle"}</Label>
            <Input id="me-phase-handle" value={handle} maxLength={60} onChange={(e) => setHandle(e.target.value)} aria-describedby="me-phase-handle-help" />
          </div>
          <Button type="submit" variant="outline">Use this handle</Button>
          <p id="me-phase-handle-help" className="w-full text-xs text-muted-foreground">Your phase comes from the rows with your handle in a usage export. The handle is kept on this device; nothing else is.</p>
        </form>
      )}
      {state === "need-profile" && (
        <p className="text-sm">The usage loaded here has several people or IDs, so your phase comes only from the GitHub handle or work email in your own profile. Open your profile file below, or load a file with only your rows (your lead can make it in Split metrics).</p>
      )}
      {(state === "no-usage" || state === "no-rows" || state === "no-id") && (
        <div className="space-y-2 text-sm">
          <p>{state === "no-rows" ? "The usage loaded on this page has no rows with your handle or work email." : "Load a GitHub Copilot usage export (NDJSON file). Your lead can give you a file with only your own rows, from Split metrics."}</p>
        </div>
      )}
      {phases?.reach && <OverallPhase phases={phases} reach={phases.reach} />}
      {phases && (
        <div className="space-y-2 border-t pt-3">
          <h3 className="text-sm font-semibold">By tool</h3>
          <ul className="space-y-2 text-sm" aria-label="Your phase by tool">
            {phases.tools.map((t) => (
              <li key={t.tool} className="grid items-center gap-x-3 gap-y-1 sm:grid-cols-[10rem_auto_1fr]">
                <span>{toolName(t.tool)}</span>
                <PhaseBar phase={t.phase} small />
                <span className="flex flex-wrap items-center gap-2">
                  <span>{t.phase} {PHASE_NAMES[t.phase]} · active on {t.activeDays} {t.activeDays === 1 ? "day" : "days"}</span>
                  <Badge variant="outline">Measured</Badge>
                </span>
              </li>
            ))}
            {/* Tools the hub can't read yet are named, so a phase from GitHub Copilot alone is not read as the whole picture. */}
            {UPCOMING_TOOLS.filter((name) => !phases.tools.some((t) => toolName(t.tool) === name)).map((name) => (
              <li key={name} className="grid items-center gap-x-3 gap-y-1 text-muted-foreground sm:grid-cols-[10rem_auto_1fr]">
                <span>{name}</span>
                <PhaseBar small />
                <span>Not counted yet: the hub can't read {name} usage yet.</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {phases && phases.tools.filter((t) => t.tool === GITHUB_COPILOT).map((t) => (
        <div key={t.tool} className="space-y-2 border-t pt-3">
          <h3 className="text-sm font-semibold">GitHub's own label</h3>
          <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
            <dt className="text-muted-foreground">How GitHub classifies you</dt>
            <dd>{t.vendorLabel ? <>{t.vendorLabel} <span className="text-muted-foreground">(GitHub's own scale, Phase 1 to 3, for your latest day, {readableDay(phases.windowEnd)}{t.mapping ? `; ${t.mapping}` : ""})</span></> : "No GitHub label in these days"}</dd>
            <dt className="text-muted-foreground">AI credits used</dt>
            <dd>{t.credits === null ? "Not in your export" : <><span className="tabular-nums">{t.credits.toLocaleString("en-GB")}</span> in these 28 days: GitHub's unit for premium use, not money. Only you see this here.</>}</dd>
          </dl>
          <p className="text-xs text-muted-foreground">GitHub's label is for one day and counts only GitHub Copilot; your phase covers 28 days and every tool in your files.</p>
        </div>
      ))}
      {phases && (
        <p className="text-xs text-muted-foreground">
          {demo ? "The demo's invented developer. " : ""}A diagnostic signal, not a performance measure. It sits beside your self-assessment result and is never merged with it.{" "}
          <Link to={{ pathname: "/reference", search: "?kpi=DEP-01" }} className="underline underline-offset-4 hover:text-foreground">How phases are counted</Link>
        </p>
      )}
      {/* The same pattern as "Your AI Fluency file": the files loaded, Remove, and load another (Mohamed, 9 Dec). */}
      {!demo && (
        <div className="space-y-3">
          {usageFiles.length > 0 && (
            <ul className="space-y-1 text-sm" aria-label="Usage exports loaded here">
              {usageFiles.map((name) => (
                <li key={name} className="flex flex-wrap items-center gap-2">
                  <span>{name}</span>
                  {onRemove && <Button type="button" variant="ghost" size="sm" onClick={() => onRemove(name)}><X aria-hidden="true" />Remove<span className="sr-only"> {name}</span></Button>}
                </li>
              ))}
            </ul>
          )}
          {otherUsage && (
            <p className="text-sm text-muted-foreground">
              The usage on this page was loaded in <Link to="/explore" state={{ tab: "data" }} className="underline underline-offset-4 hover:text-foreground">Files and data</Link>: remove it there.
            </p>
          )}
          <FileButton label={usageFiles.length ? "Load another usage export" : "Load your usage export"} accept=".ndjson,.jsonl" variant="outline" icon={FileUp} onFiles={(f) => onLoad(f[0])} />
        </div>
      )}
    </section>
  );
}

/**
 * Your AI Fluency file (ADR-0005): the stages the extension measured on your machine and its coaching tips. Files loaded
 * here go in your profile file, like one attached in the self-assessment; `files` are those, `fromProfile` the ones your
 * opened profile already holds.
 */
export function FluencyCard({ fromProfile, files, demo, onLoad, onRemove }: {
  fromProfile: readonly FluencySummary[]; files: readonly FluencySummary[]; demo: boolean;
  onLoad: (file: File) => void; onRemove: (i: number) => void;
}) {
  const f = mergeFluency([...fromProfile, ...files]);
  const tips = (f?.categories ?? []).flatMap((c) => c.tips.map((t) => ({ c: c.name, t }))).slice(0, 4);
  return (
    <section aria-labelledby="me-fluency-h" className="space-y-4 rounded-lg border p-4 sm:p-5">
      <div className="space-y-1">
        <h2 id="me-fluency-h" className="text-base font-semibold">Your AI Fluency file</h2>
        <p className="text-sm text-muted-foreground">
          Stages from 1 Skeptic to 4 Strategist, with coaching tips, from the AI Engineering Fluency tool on your machine.
        </p>
      </div>
      {f && (
        <>
          {f.categories?.length && f.generatedAt ? <p className="text-xs text-muted-foreground">Last 30 days up to {readableDay(f.generatedAt.slice(0, 10))}.</p> : null}
          <FluencyFileSummary f={f} />
          {tips.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold">Coaching tips from the extension</h3>
              <ul className="space-y-2 text-sm">
                {tips.map(({ c, t }, i) => (
                  <li key={i} className="space-y-0.5">
                    <p><span className="font-medium">{c}:</span> {t.text}</p>
                    {t.links.length > 0 && (
                      <p className="flex flex-wrap gap-x-3 text-xs">
                        {t.links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 text-primary underline-offset-2 hover:underline">{l.label}<ExternalLink className="size-3" aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a>)}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
      {files.length > 0 && (
        <ul className="space-y-1 text-sm" aria-label="AI Fluency files loaded here">
          {files.map((x, i) => (
            <li key={`${x.fileName}-${i}`} className="flex flex-wrap items-center gap-2">
              <span>{x.fileName}</span>
              <Button type="button" variant="ghost" size="sm" onClick={() => onRemove(i)}><X aria-hidden="true" />Remove<span className="sr-only"> {x.fileName}</span></Button>
            </li>
          ))}
        </ul>
      )}
      {demo ? (
        <p className="text-xs text-muted-foreground">The demo's invented developer.</p>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <FileButton label={f ? "Add a file from another machine" : "Load your AI Fluency file"} accept=".json,application/json" variant="outline" icon={FileUp} onFiles={(x) => onLoad(x[0])} />
            <span className="text-xs text-muted-foreground">One file per machine. Only stages, tips and counts are kept, never prompts or paths. Your lead sees it only if you send your profile file.</span>
          </div>
          {!f && <FluencyCommandTip />}
        </div>
      )}
    </section>
  );
}

/** A private phase goal for the next 28 days (D-10): never shown to your lead or counted in team numbers. */
export function GoalCard({ goal, current, demo, today, onSet, onClear }: {
  goal?: PhaseGoal; current?: Phase; demo: boolean; today: string; onSet: (phase: Exclude<Phase, 0>) => void; onClear: () => void;
}) {
  const [pick, setPick] = useState("");
  const options = ([1, 2, 3, 4] as const).filter((p) => current === undefined || p > current);
  return (
    <section aria-labelledby="me-goal-h" className="space-y-3 rounded-lg border p-4 sm:p-5">
      <div className="space-y-1">
        <h2 id="me-goal-h" className="text-base font-semibold">Your phase goal</h2>
        <p className="text-sm text-muted-foreground">Only you see it: never your lead, never in team numbers. Not every task needs a higher phase; pick one you want to try.</p>
      </div>
      {goal ? (
        <div className="space-y-2 text-sm">
          <p><span className="font-medium">Goal: {goal.phase} {PHASE_NAMES[goal.phase]}</span> by {readableDay(goalUntil(goal))} (set on {readableDay(goal.set)}).</p>
          <p>
            {current === undefined ? "Load your usage export to see how you're doing."
              : current >= goal.phase ? `Reached: your latest phase is ${current} ${PHASE_NAMES[current]}.`
              : `Your latest phase is ${current} ${PHASE_NAMES[current]}.${goalUntil(goal) < today ? " The 28 days are over: set a new goal, or clear it." : ""}`}
          </p>
          {(current === undefined || current < goal.phase) && <p><span className="font-medium">To try:</span> {GOAL_TIPS[goal.phase]}</p>}
          {!demo && <Button variant="outline" onClick={onClear}>Clear goal</Button>}
        </div>
      ) : options.length === 0 ? (
        <p className="text-sm">You are at the highest phase. Keep the habits that work for you.</p>
      ) : !demo && (
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (pick) { onSet(Number(pick) as Exclude<Phase, 0>); setPick(""); } }}>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Phase to reach in the next 28 days</legend>
            <RadioGroup value={pick} onValueChange={setPick} className="grid gap-1 sm:grid-cols-2">
              {options.map((p) => (
                <Label key={p} htmlFor={`goal-${p}`} className="flex cursor-pointer items-start gap-2 rounded-md border p-2 font-normal has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-muted">
                  <RadioGroupItem id={`goal-${p}`} value={String(p)} className="mt-0.5" />
                  <span><span className="block text-sm">{p} {PHASE_NAMES[p]}</span><span className="block text-xs text-muted-foreground">{PHASE_MEANING[p]}</span></span>
                </Label>
              ))}
            </RadioGroup>
          </fieldset>
          <Button type="submit" variant="outline" disabled={!pick}>Set goal</Button>
        </form>
      )}
    </section>
  );
}

/** One habit that keeps you learning (spec section 7, L1). Shown, never scored. */
export function LearningCard() {
  return (
    <section aria-labelledby="me-learn-h" className="space-y-2 rounded-lg border p-4 sm:p-5">
      <h2 id="me-learn-h" className="text-base font-semibold">A habit that keeps you learning</h2>
      <p className="text-sm">When AI writes code you don't understand, ask it to explain before you keep it.</p>
      <p className="text-xs text-muted-foreground">In Anthropic's trial, people who used AI this way kept their learning. Not part of your score.</p>
    </section>
  );
}

/** Tools people use that the hub can't read yet (Claude Code waits for its reader, step A0c). Named, never guessed. */
const UPCOMING_TOOLS = ["Claude Code"];

/**
 * The 0 to 4 phase scale as a bar, in the style of the AI Fluency stages. Each step names its phase on hover; the
 * phase is also in the text next to it, so nothing depends on hovering. `small` is the per-tool version, without labels.
 */
export function PhaseBar({ phase, small = false }: { phase?: Phase; small?: boolean }) {
  const steps = [0, 1, 2, 3, 4] as Phase[];
  if (small) {
    return (
      <span className="flex items-center gap-0.5">
        <span className="sr-only">{phase === undefined ? "No phase" : `${phase} ${PHASE_NAMES[phase]}, of 0 to 4`}</span>
        {steps.map((i) => (
          <span key={i} title={`${i} ${PHASE_NAMES[i]}`} aria-hidden="true"
            className={cn("h-2 w-5 rounded-sm", phase !== undefined && i > 0 && i <= phase ? "bg-primary" : "bg-muted")} />
        ))}
      </span>
    );
  }
  return (
    <ol className="grid grid-cols-5 gap-1" aria-label="Phases, 0 to 4">
      {steps.map((i) => (
        <li key={i} aria-current={i === phase ? "step" : undefined} title={PHASE_MEANING[i]}
          className={cn("space-y-1 text-center text-xs", i === phase ? "font-semibold text-foreground" : "text-muted-foreground")}>
          <span className={cn("block h-2 rounded-sm", phase !== undefined && i > 0 && i <= phase ? "bg-primary" : "bg-muted")} aria-hidden="true" />
          {i} {PHASE_NAMES[i]}
        </li>
      ))}
    </ol>
  );
}

/** Your phase first, on its own: the highest in any tool (ADR-0043), on the 0 to 4 scale, with the next phase named. */
function OverallPhase({ phases, reach }: { phases: MyPhases; reach: NonNullable<MyPhases["reach"]> }) {
  const { phase } = reach;
  // The 28 days before use the same rule as now: the highest phase in any tool (ADR-0043).
  const befores = phases.tools.map((t) => t.before).filter((b): b is Phase => b !== null);
  const before = befores.length ? (Math.max(...befores) as Phase) : null;
  const next = phase < 4 ? ((phase + 1) as Phase) : null;
  const change = before === null ? "no earlier 28 days in your files" : before === phase ? "the same as the 28 days before" : `${phase > before ? "up" : "down"} from ${before} ${PHASE_NAMES[before]} the 28 days before`;
  return (
    <div className="space-y-3">
      <p className="text-xl font-semibold tracking-tight">{phase} {PHASE_NAMES[phase]} <span className="text-sm font-normal text-muted-foreground">(phase {phase} of 4)</span></p>
      <PhaseBar phase={phase} />
      <p className="text-sm">{PHASE_MEANING[phase]}{next !== null && <span className="text-muted-foreground"> Next: {next} {PHASE_NAMES[next]}.</span>}</p>
      <p className="text-xs text-muted-foreground">28 days to {readableDay(phases.windowEnd)} · {change} · your highest phase in any tool</p>
    </div>
  );
}

/**
 * "Load my files" (decision 183): the folder the kit fills, `copilot-value-hub-data/me`, in one pick. The page sorts the
 * files by what is inside them; the cards keep their own buttons for one file at a time.
 */
export function LoadMyFiles({ onFiles, quiet = false }: { onFiles: (files: File[]) => void; quiet?: boolean }) {
  return (
    <div className="space-y-2 text-sm" data-testid="load-my-files">
      <div className="flex flex-wrap items-center gap-3">
        <FileButton label="Load my files" accept=".json,.ndjson,.jsonl,application/json" folder icon={FolderOpen} variant={quiet ? "outline" : "default"} onFiles={onFiles} />
        <span className="text-muted-foreground">Pick the folder <code className="rounded bg-muted px-1 font-mono text-xs">copilot-value-hub-data/me</code> in your home folder.</span>
      </div>
      <p className="text-muted-foreground">
        Your profile file, AI Fluency files and usage export load at once, each in its own card. Your browser may say it will "upload" them: they stay in this tab.
      </p>
      <Collapsible>
        <CollapsibleTrigger asChild>
          <Button variant="link" size="sm" className="h-auto p-0">No folder yet? Fill it with your AI agent</Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="pt-2">
          <ol className="list-decimal space-y-2 pl-5">
            <li><KitDownload /></li>
            <li>Ask your agent (GitHub Copilot or Claude Code): "gather my files for Copilot Value Hub". It asks before it looks in your Downloads folder, runs the AI Fluency command and puts everything in that folder.</li>
            <li>The usage export needs an org admin: ask yours, or your lead, for a file with only your rows, and save it in the same folder.</li>
          </ol>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
