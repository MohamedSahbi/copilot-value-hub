// The parts of "Where am I with AI?" (`/me`, step B1): six quick questions, the result on two axes, the change since
// the result before, one or two tips, and keeping the result in your own profile file. Private to the person.
import { useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  AXIS_MEANING, AXIS_NAME, CHECK_ITEMS, QUADRANTS, SCALE, SUGGESTED_GAP_DAYS, THRESHOLDS, daysBetween,
  type Axis, type Change, type CheckItem, type CheckResult, type QuadrantId,
} from "@/data/self-check";
import { cn } from "@/lib/utils";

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
      className={cn("min-h-16 rounded-md border p-2", id === current ? "border-2 border-primary bg-accent/60 font-medium" : "text-muted-foreground")}>
      {QUADRANTS[id].name}{id === current && <span className="block font-normal text-foreground">You are here</span>}
    </div>
  );
  const axis = "text-muted-foreground";
  return (
    <figure className="space-y-1 text-xs">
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

function axisLine(axis: Axis, r: CheckResult): string {
  const score = axis === "fluency" ? r.fluency : r.fundamentals;
  if (score === null) return "No answers yet";
  if (axis === "fluency") {
    const high = score >= THRESHOLDS.fluencyHigh;
    return `${score} of 100 · ${r.stage} stage · ${high ? `high (${THRESHOLDS.fluencyHigh} or more)` : `early (under ${THRESHOLDS.fluencyHigh})`}`;
  }
  const strong = score >= THRESHOLDS.fundamentalsStrong;
  return `${score} of 100 · ${strong ? `strong (${THRESHOLDS.fundamentalsStrong} or more)` : `developing (under ${THRESHOLDS.fundamentalsStrong})`}`;
}

/** The latest result: where you are on the two axes, and how sure it is. */
export function ResultCard({ r, demo, onSharpen, onAgain }: { r: CheckResult; demo: boolean; onSharpen?: () => void; onAgain?: () => void }) {
  if (!r.quadrant) return null;
  return (
    <section aria-labelledby="me-result-h" className="space-y-4 rounded-lg border p-4 sm:p-5">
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
      <div className="grid gap-5 md:grid-cols-[1fr_auto] md:items-start">
        <div className="space-y-3">
          <p className="text-2xl font-semibold tracking-tight">{r.quadrant.name}</p>
          <p className="text-sm">{r.quadrant.meaning}</p>
          <dl className="space-y-2 text-sm">
            {(["fluency", "fundamentals"] as const).map((a) => (
              <div key={a}>
                <dt className="font-medium">{AXIS_NAME[a]}: <span className="font-normal tabular-nums">{axisLine(a, r)}</span></dt>
                <dd className="text-muted-foreground">{AXIS_MEANING[a]}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="md:w-72"><QuadrantGrid current={r.quadrant.id} /></div>
      </div>
      <Collapsible>
        <CollapsibleTrigger asChild><Button variant="ghost" size="sm" className="-ml-2">How this is calculated</Button></CollapsibleTrigger>
        <CollapsibleContent className="space-y-2 text-sm text-muted-foreground">
          <p>Each answer counts 0 (never, or rarely true) to 4 (daily, or always true). Each axis is the sum of its answers ÷ (4 × questions answered) × 100, rounded.</p>
          <p>Agentic fluency is high from {THRESHOLDS.fluencyHigh}; its stages are Skeptic (0–24), Explorer (25–49), Collaborator (50–74) and Strategist (75–100). Fundamentals are strong from {THRESHOLDS.fundamentalsStrong}. These are initial thresholds, not yet tested with developers, so read the result as a starting point.</p>
          <p>{r.provisional ? `This first result uses ${r.answered} of the ${CHECK_ITEMS.length} questions. Sharpen it with the other ${CHECK_ITEMS.length - r.answered}.` : `This result uses all ${CHECK_ITEMS.length} questions.`} It is your own view of the last two weeks, not a measure of skill, and it is never merged with your usage data.</p>
        </CollapsibleContent>
      </Collapsible>
      {!demo && (onSharpen || onAgain) && (
        <div className="flex flex-wrap gap-3">
          {onSharpen && <Button onClick={onSharpen}>Sharpen this result</Button>}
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

/** What changed since the result before. With one result: how to see a change next time. */
export function ChangeCard({ change, latestDay, today, demo }: { change?: Change; latestDay: string; today: string; demo?: boolean }) {
  const gap = daysBetween(latestDay, today);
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
      {!demo && <p className="text-xs text-muted-foreground">
        {gap >= 0 && gap < SUGGESTED_GAP_DAYS ? `One result a month, so results compare well: you can answer again from ${readableDay(addDays(latestDay, SUGGESTED_GAP_DAYS))}.` : "It has been a month or more: a good time to answer again."}
      </p>}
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
      <ul className="list-disc space-y-1.5 pl-5 text-sm">{r.quadrant.tips.map((t) => <li key={t}>{t}</li>)}</ul>
    </section>
  );
}

/** Without a profile of your own in this tab: what the profile file needs before it can be made. */
export function MakeProfileForm({ team: initialTeam, handle: initialHandle, onMake }: {
  team: string; handle: string; onMake: (p: { team: string; name: string; handle: string }) => void;
}) {
  const [team, setTeam] = useState(initialTeam);
  const [name, setName] = useState("");
  const [handle, setHandle] = useState(initialHandle);
  const [tried, setTried] = useState(false);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!team.trim()) { setTried(true); document.getElementById("me-team")?.focus(); return; }
    onMake({ team: team.trim(), name: name.trim(), handle: handle.trim().replace(/^@/, "") });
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
      <div className="grid gap-1">
        <Label htmlFor="me-handle">GitHub handle (optional)</Label>
        <Input id="me-handle" value={handle} maxLength={60} onChange={(e) => setHandle(e.target.value)} aria-describedby="me-handle-help" />
        <p id="me-handle-help" className="text-xs text-muted-foreground">Kept on this device, to know your file next time.</p>
      </div>
      <div className="sm:col-span-3"><Button type="submit">Make my profile file</Button></div>
    </form>
  );
}
