import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { FolderOpen, PlayCircle, Plus, Printer, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { boardById } from "@/data/boards";
import { HOURS_PER_YEAR, bandText, shareBoxAfter, shareFromPercent, shareText } from "@/data/costs";
import { addDemo, hasDemo, nothingLoaded, removeDemo, shownCosts } from "@/data/demo";
import { MIN_MERGED_PRS } from "@/data/delivery";
import { MAX_STORIES, MONEY_MAX, VALUE_TYPES, cleanStory, mergeStories, storiesSummary, type ValueStory, type ValueType } from "@/data/stories";
import { relChange, valueBoard, type CostLine, type Delivered, type TimeSaved, type ValueShown } from "@/data/value-board";
import { BoardHeader, BoardLinks, SettingsLink, DemoBar } from "@/features/board-frame";
import { HowSure, Tile } from "@/features/board-tile";
import { useHub } from "@/features/hub-context";
import { KitDownload } from "@/features/kit";
import { MovementTile } from "@/features/movement-tile";
import { ConfidenceBadge, HowCalculated } from "@/features/shared";
import { countPage, track } from "@/lib/stats";
import { teamChoice } from "@/data/team-board";
import { countedRecords } from "@/data/roster";
import { teamValues } from "@/data/value-chain";
import { CostForm } from "@/features/cost-form";

// The VP board (step B3a, spec "Boards" and "Cost view"; layout D, decision 204): a strip of changes since the start
// in plain words, then "What changed", "What people say" and "What it costs". Output and quality come from the
// delivery file, whatever hosts the code (decision 203). Nothing names or ranks a person.

const DELIVERY_FILE = "the delivery file (CSV, one row per team and week)";
const USAGE_FILE = "the GitHub Copilot usage export (NDJSON)";
const PROFILES = "people's profiles (or a team pack)";

function day(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
const num = (x: number, digits = 1) => x.toLocaleString("en-GB", { maximumFractionDigits: digits });
const pct = (x: number) => `${Math.round(x * 100)}%`;
/** A return with its sign: "+44%", "−7%", "0%". */
const signedPct = (x: number) => { const n = Math.round(x * 100); return `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n)}%`; };
const days = (hours: number) => `${num(hours / 24)} days`;
const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;
const prsWord = (x: number) => `${num(x)} merged pull requests (PRs) a week`;

/** One headline: the change in words with an arrow for the number's direction, never a colour (decision 204). */
interface Headline { id: string; big: string; arrow?: "up" | "down"; label: string; detail: string; label2: string }

/** "▲ 25% more", "▼ 12% faster": the arrow is the number's direction; the word says what it means. */
function changeWords(rel: number, up: string, down: string): { big: string; arrow?: "up" | "down" } {
  const r = Math.round(Math.abs(rel) * 100);
  if (r === 0) return { big: "Same" };
  return { big: `${r}% ${rel > 0 ? up : down}`, arrow: rel > 0 ? "up" : "down" };
}

function headlines(d: Delivered | null, t: ValueShown<TimeSaved>): Headline[] {
  const out: Headline[] = [];
  if (d?.output.now.ok) {
    const o = d.output.now.value, s = d.output.start;
    const rel = s ? relChange(o.perPerson, s.perPerson) : null;
    out.push({
      id: "output", label: "Work delivered per person", label2: "Measured",
      ...(rel === null ? { big: num(o.perPerson) } : changeWords(rel, "more", "fewer")),
      detail: `${prsWord(o.perPerson)}${s ? `, was ${num(s.perPerson)}` : ""}. A PR is one finished piece of code work, merged after review.`,
    });
  }
  if (d?.leadTime.now.ok) {
    const now = d.leadTime.now.value, s = d.leadTime.start;
    const rel = s !== null ? relChange(now, s) : null;
    out.push({
      id: "lead", label: "Time to ship", label2: "Solid",
      ...(rel === null ? { big: days(now) } : changeWords(rel, "slower", "faster")),
      detail: `${days(now)} from first change to production${s !== null ? `, was ${days(s)}` : ""}. Lower is faster.`,
    });
  }
  if (d?.failures.now.ok) {
    const now = d.failures.now.value, s = d.failures.start;
    const pts = s === null ? null : Math.round(now * 100) - Math.round(s * 100);
    out.push({
      id: "failures", label: "Releases that failed", label2: "Solid",
      ...(pts === null ? { big: pct(now) } : pts === 0 ? { big: "Same" } : { big: `${Math.abs(pts)} ${Math.abs(pts) === 1 ? "point" : "points"} ${pts > 0 ? "more" : "fewer"}`, arrow: pts > 0 ? "up" as const : "down" as const }),
      detail: `${pct(now)} of releases failed${s !== null ? `, was ${pct(s)}` : ""}. Lower is better.`,
    });
  }
  if (t.ok) {
    out.push({
      id: "saved", label: "Time people say they save", label2: "Estimated",
      big: `${num(t.value.low)} to ${num(t.value.high)} h`,
      detail: `A week, typical answer. ${t.value.answered} of ${people(t.value.of)} answered. People misjudge their own speed.`,
    });
  }
  return out;
}

function Arrow({ dir }: { dir?: "up" | "down" }) {
  return dir ? <span aria-hidden="true" className="mr-1 text-xl">{dir === "up" ? "▲" : "▼"}</span> : null;
}

function Hero({ d, list, missing }: { d: Delivered | null; list: Headline[]; missing: string[] }) {
  return (
    <section aria-labelledby="since-h" className="space-y-3 rounded-lg border bg-muted/40 p-4 break-inside-avoid sm:p-6" data-testid="tile-since">
      <h2 id="since-h" className="text-lg font-semibold tracking-tight">Since the start</h2>
      <p className="text-sm text-muted-foreground">
        {d?.start ? `Each change compares the latest 4 weeks (${day(d.now.from)} to ${day(d.now.to)}) with the first 4 weeks loaded (${day(d.start.from)} to ${day(d.start.to)}). ` : d ? `The latest 4 weeks, ${day(d.now.from)} to ${day(d.now.to)}. Changes show once 8 weeks are loaded. ` : ""}
        Each number comes from its own source: read them side by side, they are not added up.
      </p>
      {list.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" data-testid="headlines">
          {list.map((h) => (
            <li key={h.id} className="space-y-1 border-t pt-3" data-testid={`headline-${h.id}`}>
              <p className="text-2xl font-semibold tracking-tight tabular-nums"><Arrow dir={h.arrow} />{h.big}</p>
              <p className="font-medium">{h.label}</p>
              <p className="text-sm text-muted-foreground">{h.detail}</p>
              <HowSure label={h.label2} />
            </li>
          ))}
        </ul>
      )}
      {missing.length > 0 && <p className="text-sm" data-testid="hero-missing">{list.length ? "Still to fill: " : "Nothing to show yet. "}{missing.join(" ")}</p>}
    </section>
  );
}

/** Why a number doesn't show. A count under N never prints the count itself (AT-02). */
function Why({ s, floor, file }: { s: Exclude<ValueShown<unknown>, { ok: true }>; floor: number; file: string }) {
  if (s.reason === "no-data") return <p className="text-sm"><span className="font-medium">Not in the loaded files yet.</span> {`It comes from ${file}.`}</p>;
  if (s.reason === "too-few-prs") return <p className="text-sm"><span className="font-medium">Not enough pull requests.</span> {`Fewer than ${MIN_MERGED_PRS} merged in the 4 weeks, so one PR would move it a lot.`}</p>;
  if (s.reason === "no-usage") return <p className="text-sm"><span className="font-medium">No people loaded for these teams.</span> {`Numbers show once ${USAGE_FILE} for the same weeks, or ${PROFILES}, shows at least ${floor} people behind them.`}</p>;
  return <p className="text-sm"><span className="font-medium">Not enough people.</span> {`Fewer than ${floor}. Numbers show from ${floor} (the Circle's "Hide teams with fewer than ${floor} people").`} Change in <SettingsLink />.</p>;
}

function OutputTile({ d, floor }: { d: Delivered; floor: number }) {
  const n = d.output.now, s = d.output.start;
  return (
    <Tile id="output" title="Work delivered per person a week" kpis={["OUT-01", "OUT-04"]} label="Measured"
      intro={`Merged pull requests (PRs) per person who used AI, per week, ${day(d.now.from)} to ${day(d.now.to)}. From ${DELIVERY_FILE}: it covers Azure DevOps and GitHub alike. PR size sits beside it, so bigger pieces don't count as more.`}>
      {n.ok ? (
        <>
          <p className="text-2xl font-semibold tracking-tight" data-testid="output">{num(n.value.perPerson)} <span className="text-base font-normal">merged PRs a week per person{s ? `, was ${num(s.perPerson)}` : ""}</span></p>
          <p className="text-sm">
            {`${n.value.prs} merged in the 4 weeks by ${d.teams} ${d.teams === 1 ? "team" : "teams"}; ${people(n.value.people)} used Copilot then${d.byTeam ? "" : " (everyone in the usage export: load profiles to match people to the file's teams)"}.`}
            <ConfidenceBadge n={n.value.people} />
          </p>
          {n.value.size !== null && <p className="text-sm">{`PR size: ${num(n.value.size, 0)} lines changed, typical${s?.size != null ? `, was ${num(s.size, 0)}` : ""}.`}</p>}
        </>
      ) : <Why s={n} floor={floor} file={DELIVERY_FILE} />}
      <HowCalculated>
        <li>All merged PRs in the teams' repositories count, not only those written with AI.</li>
        <li>Divided by the people who used Copilot on at least one day in the 4 weeks, then by 4.</li>
        <li>A link, not proof that AI caused it. Read it next to PR size and failed releases: more PRs that are bigger or fail more is not better.</li>
        <li>Needs {MIN_MERGED_PRS} merged PRs in the 4 weeks.</li>
      </HowCalculated>
    </Tile>
  );
}

function ShipTile({ d, floor }: { d: Delivered; floor: number }) {
  const l = d.leadTime.now, f = d.failures.now;
  return (
    <Tile id="ship" title="Time to ship, with failed releases" kpis={["OC-01", "OC-02"]} label="Solid"
      intro={`Days from first change to production, and the share of releases that failed, ${day(d.now.from)} to ${day(d.now.to)}. Speed always sits next to quality. From ${DELIVERY_FILE}.`}>
      {l.ok ? <p className="text-2xl font-semibold tracking-tight" data-testid="lead-time">{days(l.value)} <span className="text-base font-normal">typical time to ship{d.leadTime.start !== null ? `, was ${days(d.leadTime.start)}` : ""}</span></p>
        : <Why s={l} floor={floor} file={`the lead_time_hours_median column of ${DELIVERY_FILE}`} />}
      {f.ok ? <p className="text-sm" data-testid="failures">{`Failed releases: ${pct(f.value)}${d.failures.start !== null ? `, was ${pct(d.failures.start)}` : ""}.`}</p>
        : <Why s={f} floor={floor} file={`the deploys and change_failure_rate columns of ${DELIVERY_FILE}`} />}
      <HowCalculated>
        <li>Time to ship: the median of each team's weekly median, in days.</li>
        <li>Failed releases: failed deployments divided by deployments, over the 4 weeks.</li>
        <li>Time to ship runs from a PR's first commit to the first successful production deployment after it merges.</li>
        <li>The delivery kit counts both from deployments to an environment named production or prod, or ending in -prod (GitHub, or Azure Pipelines). Without one, the card says which column is empty; you can fill it by hand.</li>
      </HowCalculated>
    </Tile>
  );
}

function SavedTile({ t, floor }: { t: ValueShown<TimeSaved>; floor: number }) {
  return (
    <Tile id="saved" title="Time people say they save" kpis={["EXP-01"]} label="Estimated"
      intro="Hours a week people say AI saves them, from their latest self-assessment. People misjudge their own speed (a study found developers felt 20% faster while they were 19% slower), so this is never ROI on its own.">
      {t.ok ? (
        <>
          <p className="text-2xl font-semibold tracking-tight" data-testid="saved">{num(t.value.low)} to {num(t.value.high)} hours <span className="text-base font-normal">a week, typical answer</span></p>
          <p className="text-sm">{t.value.answered} of {people(t.value.of)} answered.<ConfidenceBadge n={t.value.answered} /></p>
        </>
      ) : <Why s={t} floor={floor} file={`${PROFILES}: the question "About how much time does AI save you a week?"`} />}
      <HowCalculated>
        <li>Each person picks a band (for example 2 to 4 hours). The card shows the middle person's band.</li>
        <li>Published studies find about 3.6 to 4.7 hours a week (DX, 2025), also self-reported.</li>
      </HowCalculated>
    </Tile>
  );
}

const money = (n: number, currency: string) => `${n >= 100 ? Math.round(n).toLocaleString("en-GB") : n.toLocaleString("en-GB", { maximumFractionDigits: 2 })}${currency ? ` ${currency}` : ""}`;

interface StoryDraft { title: string; team: string; type: ValueType | ""; problem: string; low: string; high: string; evidence: string }
const EMPTY_DRAFT: StoryDraft = { title: "", team: "", type: "", problem: "", low: "", high: "", evidence: "" };

function StoryForm({ teams, currency, onSave, onCancel }: { teams: string[]; currency: string; onSave: (s: ValueStory) => void; onCancel: () => void }) {
  const [d, setD] = useState<StoryDraft>({ ...EMPTY_DRAFT, team: teams.length === 1 ? teams[0] : "" });
  const [failed, setFailed] = useState(false);
  const low = Number(d.low), high = Number(d.high);
  const rangeOk = d.low.trim() !== "" && d.high.trim() !== "" && Number.isFinite(low) && Number.isFinite(high) && low >= 0 && low <= high && high <= MONEY_MAX;
  const ok = d.title.trim() && d.team.trim() && d.type && rangeOk;
  const save = () => {
    if (!ok) return;
    const added = new Date().toISOString().slice(0, 10);
    // The same check a team pack gets on loading, so a story saved here always loads again (PR #64 review).
    const story = cleanStory({ id: `story-${Date.now().toString(36)}`, title: d.title, team: d.team, type: d.type, problem: d.problem, low, high, evidence: d.evidence, added });
    if (story) onSave(story); else setFailed(true);
  };
  const unit = currency ? ` (${currency})` : "";
  return (
    <div className="space-y-3 rounded-md border p-3" data-testid="story-form">
      <p className="text-sm text-muted-foreground">Name the team, never a person. Stories stay in this tab and go in the team pack you save.</p>
      <div className="grid gap-1.5"><Label htmlFor="story-title">Title</Label><Input id="story-title" maxLength={80} value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} /></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="story-team">Team</Label>
          {teams.length ? (
            <Select value={d.team} onValueChange={(v) => setD({ ...d, team: v })}>
              <SelectTrigger id="story-team"><SelectValue placeholder="Pick a team" /></SelectTrigger>
              <SelectContent>{teams.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
            </Select>
          ) : <Input id="story-team" maxLength={80} value={d.team} onChange={(e) => setD({ ...d, team: e.target.value })} />}
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="story-type">Kind of value</Label>
          <Select value={d.type} onValueChange={(v) => setD({ ...d, type: v as ValueType })}>
            <SelectTrigger id="story-type"><SelectValue placeholder="Pick one" /></SelectTrigger>
            <SelectContent>{VALUE_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid gap-1.5"><Label htmlFor="story-problem">What it solved or unblocked</Label><Textarea id="story-problem" rows={3} maxLength={400} value={d.problem} onChange={(e) => setD({ ...d, problem: e.target.value })} /></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5"><Label htmlFor="story-low">Value, low end{unit}</Label><Input id="story-low" type="number" min={0} inputMode="decimal" value={d.low} onChange={(e) => setD({ ...d, low: e.target.value })} /></div>
        <div className="grid gap-1.5"><Label htmlFor="story-high">Value, high end{unit}</Label><Input id="story-high" type="number" min={0} inputMode="decimal" value={d.high} onChange={(e) => setD({ ...d, high: e.target.value })} /></div>
      </div>
      {d.low.trim() !== "" && d.high.trim() !== "" && !rangeOk && <p className="text-sm text-red-800 dark:text-red-300">The low end must be 0 or more and no higher than the high end, up to {MONEY_MAX.toLocaleString("en-GB")}.</p>}
      <div className="grid gap-1.5">
        <Label htmlFor="story-evidence">Evidence (optional)</Label>
        <Input id="story-evidence" maxLength={120} aria-describedby="story-evidence-help" value={d.evidence} onChange={(e) => setD({ ...d, evidence: e.target.value })} />
        <p id="story-evidence-help" className="text-sm text-muted-foreground">The number it moves or where to check it, for example "lead time" or "support tickets".</p>
      </div>
      {failed && <p className="text-sm text-red-800 dark:text-red-300" role="alert">The story could not be saved: check the title, the team, the kind of value and the range.</p>}
      <div className="flex flex-wrap gap-3"><Button disabled={!ok} onClick={save}>Save the story</Button><Button variant="outline" onClick={onCancel}>Cancel</Button></div>
    </div>
  );
}

function StoriesTile({ stories, teams, currency, onAdd, onRemove }: { stories: ValueStory[]; teams: string[]; currency: string; onAdd: (s: ValueStory) => void; onRemove: (id: string) => void }) {
  const [adding, setAdding] = useState(false);
  const sum = storiesSummary(stories);
  return (
    <Tile id="stories" title="Value stories" kpis={["OC-06"]} label="Estimated"
      intro="What AI unblocked, written by leads: the problem, the value range they estimate and the number it moves. Shown beside the numbers, never added to them.">
      {sum.count ? (
        <>
          <p className="text-2xl font-semibold tracking-tight" data-testid="stories">{sum.count} {sum.count === 1 ? "story" : "stories"} <span className="text-base font-normal">worth {money(sum.low, currency)} to {money(sum.high, currency)}, as the teams estimate</span></p>
          <ul className="space-y-2">
            {stories.map((s) => (
              <li key={s.id} className="space-y-0.5 border-t pt-2 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium">{s.title}</p>
                  <Button variant="ghost" size="sm" className="print:hidden" onClick={() => onRemove(s.id)} aria-label={`Remove the story "${s.title}"`}><Trash2 aria-hidden="true" /></Button>
                </div>
                <p className="text-muted-foreground">{`${s.team} · ${s.type} · ${money(s.low, currency)} to ${money(s.high, currency)} · added ${day(s.added)}`}</p>
                {s.problem && <p>{s.problem}</p>}
                {s.evidence && <p className="text-muted-foreground">Evidence: {s.evidence}</p>}
              </li>
            ))}
          </ul>
        </>
      ) : <p className="text-sm"><span className="font-medium">No story yet.</span> A story leaders can repeat often explains value better than any chart.</p>}
      {!adding && stories.length >= MAX_STORIES && <p className="text-sm">{`Up to ${MAX_STORIES} stories: remove one to add another.`}</p>}
      {adding ? <StoryForm teams={teams} currency={currency} onCancel={() => setAdding(false)} onSave={(s) => { onAdd(s); setAdding(false); }} />
        : stories.length < MAX_STORIES && <Button variant="outline" className="print:hidden" onClick={() => setAdding(true)}><Plus aria-hidden="true" />Add a value story</Button>}
    </Tile>
  );
}

const SHARE_PICKS = [25, 50, 75] as const;

function ShareInput({ share, onChange }: { share?: number; onChange: (v: number | undefined) => void }) {
  const [text, setText] = useState(shareText(share));
  // A share that changes from outside (a team pack loaded) replaces what the box shows (PR #64 review).
  const [seen, setSeen] = useState(share);
  if (seen !== share) {
    setSeen(share);
    setText(shareBoxAfter(text, share));
  }
  const set = (v: string) => { setText(v); onChange(v.trim() === "" ? undefined : shareFromPercent(Number(v))); };
  const bad = text.trim() !== "" && shareFromPercent(Number(text)) === undefined;
  return (
    <div className="space-y-2" data-testid="share">
      <Label htmlFor="roi-share" className="font-medium">Share of saved time that becomes delivered work</Label>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1"><Input id="roi-share" type="number" min={1} max={100} inputMode="numeric" className="w-24" aria-describedby="roi-share-help" value={text} onChange={(e) => set(e.target.value)} /><span aria-hidden="true">%</span></div>
        {SHARE_PICKS.map((p) => <Button key={p} variant="outline" size="sm" className="print:hidden" aria-pressed={text === String(p)} onClick={() => set(String(p))}>{p}%</Button>)}
      </div>
      <p id="roi-share-help" className="text-sm text-muted-foreground">Your own assumption, with no default. Example: people save 4 hours a week, but half goes into meetings, longer reviews or slack. Then the share is 50%, and only 2 hours count. Ask finance or controlling if they have a figure.</p>
      {bad && <p className="text-sm text-red-800 dark:text-red-300">Type a whole number from 1 to 100.</p>}
    </div>
  );
}

function CostTile({ c, share, onShare, scope }: { c: CostLine; share?: number; onShare: (v: number | undefined) => void; scope?: string }) {
  const cur = c.currency;
  // A team with a typical developer cost instead of a typed hourly cost: what uses the hourly cost is Estimated.
  const band = c.estimated.length > 0;
  return (
    <Tile id="cost" wide title={`Cost, break-even and return${scope ? ` · ${scope}` : ""}`} kpis={["INV-01", "INV-03"]}
      intro={'Shown because "Costs per team" is on for this Circle. Seats, AI credits, training and practice this month, typed per team below, for teams at or above the Circle\'s smallest team size.'}>
      {c.teams.length ? (
        <>
          {/* Cost and return side by side: the two numbers a VP asks for first (decision 216). */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-md border p-3">
              {/* How sure sits on each number, not on the card (decision 228): seats and credits are typed, so Solid. */}
              <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">This month costs<HowSure label={band ? "Partly estimated" : "Solid"} /></p>
              <p className="text-2xl font-semibold tracking-tight" data-testid="cost-total">{money(c.total, cur)}</p>
              {band && (
                <ul className="space-y-1 text-xs" data-testid="cost-parts">
                  <li className="flex flex-wrap items-center gap-x-2">{money(c.seatsAndCredits, cur)} seats and AI credits, typed<HowSure label="Solid" /></li>
                  <li className="flex flex-wrap items-center gap-x-2">{money(c.trainingAndPractice, cur)} training and practice, hours × hourly cost<HowSure label="Estimated" /></li>
                </ul>
              )}
              <p className="text-xs text-muted-foreground">
                {c.teams.length} {c.teams.length === 1 ? "team" : "teams"}
                {c.perPr !== null && <span data-testid="cost-per-pr">{` · about ${money(c.perPr, cur)} per merged PR (all PRs, not only those written with AI)`}</span>}
              </p>
            </div>
            <div className="rounded-md border p-3" data-testid="roi-box">
              <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">It brings back<HowSure label="Estimated" /></p>
              {c.roi ? (
                <>
                  <p className="text-2xl font-semibold tracking-tight" data-testid="roi">about {signedPct(c.roi[1])}</p>
                  <p className="text-xs" data-testid="roi-range">
                    {`${money(100, cur)} spent brings back about ${money(Math.max(0, 100 * (1 + c.roi[1])), cur)} of delivered work. From ${signedPct(c.roi[0])} if people save the least they said${c.roi[0] < 0 ? " (a loss)" : ""} to ${signedPct(c.roi[2])} if they save the most, from the hours people say they save.`}
                  </p>
                </>
              ) : <p className="text-sm" data-testid="roi-none">Set the share below to see the return: saved time isn't delivered work on its own.</p>}
            </div>
          </div>
          <p className="text-sm" data-testid="break-even"><span className="font-medium">{`Break-even: ${num(c.breakEven)} ${num(c.breakEven) === "1" ? "hour" : "hours"}`}</span>{` saved per person a week covers this cost. ${c.above} of ${people(c.answered)} who answered say they save at least that. `}<HowSure label={band ? "Estimated" : "Solid"} /></p>
          {c.estimated.length > 0 && (
            <p className="text-sm" data-testid="cost-band">
              <span className="font-medium">Estimated hourly cost</span>{` for ${c.estimated.map((e) => `${e.team} (${bandText(e.band, cur)} band)`).join(", ")}: a typical developer cost picked below, not typed. It counts in training, practice, break-even and the return, so those are Estimated.`}
            </p>
          )}
          <div className="space-y-2 border-t pt-3">
            <ShareInput share={share} onChange={onShare} />
          </div>
        </>
      ) : <p className="text-sm"><span className="font-medium">No team has all it needs yet.</span> Each team needs its costs and an hourly cost below (type it, or pick a typical developer cost), and enough people who answered how much time they save.</p>}
      {c.left.length > 0 && <p className="text-sm text-muted-foreground">{`Not counted: ${c.left.map((l) => `${l.team} (${l.why})`).join("; ")}.`}</p>}
      <HowCalculated>
        <li>Break-even = this month's cost ÷ (people who answered × 4.33 weeks × each team's hourly cost).</li>
        <li>Return = (hours saved × 4.33 × hourly cost × the share − cost) ÷ cost, for the low, typical and high answers. Only people who answered count; nobody is extrapolated.</li>
        <li>A typical developer cost picked below becomes an hourly cost: the yearly amount ÷ {HOURS_PER_YEAR.toLocaleString("en-GB")} working hours. Then training, practice and break-even say Estimated; seats and AI credits stay Solid, since they are typed.</li>
        <li>Value stories are not added in: they would count some hours twice.</li>
      </HowCalculated>
    </Tile>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-3">
      <h2 id={id} className="text-lg font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

/** `/value`: is AI paying off, for every team in the Circle (ADR-0038, ADR-0040, ADR-0044; decisions 201–204). */
export function ValueBoardPage() {
  const b = boardById("value");
  const { state, commit } = useHub();
  useEffect(() => { countPage("value"); }, []);
  const demo = hasDemo(state);
  const blank = nothingLoaded(state) && state.activity.length === 0 && state.delivery.length === 0 && state.stories.length === 0;
  const costs = useMemo(() => shownCosts(state.costs), [state.costs]);
  // The team picker (B5b): "All teams", or one row of `/team`, so a lead with several teams sees their own. `/team`'s
  // costs link opens this page with its team picked.
  const choice = useMemo(() => teamChoice({ records: state.records, settings: state.settings }), [state.records, state.settings]);
  const asked = (useLocation().state as { team?: unknown } | null)?.team;
  const [picked, setPicked] = useState<string>(typeof asked === "string" ? asked : "all");
  const unit = choice.units.find((u) => u.key === picked);
  const v = useMemo(() => valueBoard({ ...state, costs }, unit?.teams), [state, costs, unit]);
  const costRows = useMemo(() => {
    const counted = countedRecords([...state.records], state.settings).filter((r) => !unit || unit.teams.includes(r.team.trim()));
    return teamValues(counted, [...state.metrics], costs, state.settings).rows;
  }, [state.records, state.metrics, state.settings, costs, unit]);
  // Teams with costs but no profile on the page (a costs-only pack loaded first): say so, never drop them silently.
  const noProfiles = useMemo(() => {
    const known = new Set(state.records.map((r) => r.team));
    return unit ? [] : Object.keys(costs.teams).filter((t) => Object.keys(costs.teams[t]).length > 0 && !known.has(t)).sort();
  }, [state.records, costs, unit]);
  const setCosts = (c: typeof state.costs) => commit((cur) => ({ ...cur, costs: c }));
  const d = v.delivered;
  const list = headlines(d, v.timeSaved);
  const teams = useMemo(() => [...new Set(state.records.map((r) => r.team.trim()).filter(Boolean))].sort(), [state.records]);
  const tryDemo = () => { commit(addDemo); track("demo-opened"); };
  const setShare = (share: number | undefined) => commit((cur) => {
    const { share: _old, ...rest } = cur.costs;
    void _old;
    return { ...cur, costs: share === undefined ? rest : { ...rest, share } };
  });
  const addStory = (s: ValueStory) => { commit((cur) => ({ ...cur, stories: mergeStories(cur.stories, [s]) })); track("value-story-added"); toast.success(`Added "${s.title}".`); };
  const removeStory = (id: string) => commit((cur) => ({ ...cur, stories: cur.stories.filter((s) => s.id !== id) }));
  const exportPage = () => { track("value-page-printed"); window.print(); };

  // What still waits for a file, in one line each (DESIGN.md: a card with nothing to show is not drawn).
  const missing: string[] = [];
  if (!d) missing.push(`Work delivered, time to ship and failed releases come from ${DELIVERY_FILE}.`);
  else {
    if (!d.leadTime.now.ok && d.leadTime.now.reason === "no-data") missing.push("Time to ship needs lead times in the delivery file.");
    if (!d.failures.now.ok && d.failures.now.reason === "no-data") missing.push("Failed releases need deployments in the delivery file.");
  }
  if (!v.timeSaved.ok && v.timeSaved.reason === "no-data") missing.push(`Time saved comes from ${PROFILES}.`);
  if (!v.movement) missing.push(`Phases need ${PROFILES} and ${USAGE_FILE}.`);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6 print:max-w-none print:p-0">
      <BoardHeader b={b} />

      {demo && <DemoBar what="teams, numbers and stories" onLeave={() => commit(removeDemo)} />}

      {blank ? (
        <section aria-labelledby="value-empty-h" className="space-y-3 rounded-lg border bg-muted/40 p-5">
          <h2 id="value-empty-h" className="text-lg font-semibold tracking-tight">Nothing is loaded yet</h2>
          <p className="text-sm">This board needs {DELIVERY_FILE} for work delivered, time to ship and failed releases; {PROFILES} for the time people say they save; and {USAGE_FILE} for phases. Everything stays in this browser tab.</p>
          <div className="flex flex-wrap items-center gap-3">
            {/* Same order on every board: your own first step, then the demo (decision 142). */}
            <Button asChild><Link to="/files"><FolderOpen aria-hidden="true" />Load files</Link></Button>
            <Button variant="secondary" onClick={tryDemo}><PlayCircle aria-hidden="true" />Try the demo</Button>
          </div>
          <p className="text-sm text-muted-foreground">The demo shows invented teams, numbers and stories, so you can picture this board.</p>
        </section>
      ) : (
        <>
          {choice.units.length > 0 && (
            <div className="flex flex-wrap items-end gap-4 print:hidden">
              <div className="grid gap-1">
                <Label htmlFor="value-team" className="text-xs text-muted-foreground">Team</Label>
                <Select value={unit ? unit.key : "all"} onValueChange={setPicked}>
                  <SelectTrigger id="value-team" size="sm" className="min-w-56" aria-label="Team"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All teams</SelectItem>
                    {choice.units.map((u) => <SelectItem key={u.key} value={u.key}>{u.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <p className="text-sm text-muted-foreground">{unit ? `${unit.combined ? `${unit.teams.join(", ")} · ` : ""}${v.people} ${v.people === 1 ? "person" : "people"} with a profile` : `Every team together · ${v.people} ${v.people === 1 ? "person" : "people"} with a profile`}</p>
            </div>
          )}
          <p className="hidden text-sm print:block">{unit ? `Team: ${unit.label}` : "All teams"}</p>

          <Hero d={d} list={list} missing={missing} />

          {(d || v.movement) && (
            <Section id="changed-h" title="What changed">
              <div className="grid gap-4 md:grid-cols-2">
                {d && <OutputTile d={d} floor={v.floor} />}
                {d && <ShipTile d={d} floor={v.floor} />}
                {v.movement && <div className="md:col-span-2"><MovementTile m={v.movement} floor={v.floor} every /></div>}
              </div>
            </Section>
          )}

          <Section id="say-h" title="What people say">
            <div className="grid gap-4 md:grid-cols-2">
              <SavedTile t={v.timeSaved} floor={v.floor} />
              <StoriesTile stories={unit ? state.stories.filter((x) => unit.teams.includes(x.team.trim())) : state.stories} teams={unit ? unit.teams : teams} currency={costs.currency} onAdd={addStory} onRemove={removeStory} />
            </div>
          </Section>

          <Section id="cost-h" title="What it costs">
            {!state.settings.costs ? (
              <p className="rounded-lg border p-4 text-sm" data-testid="cost-off">
                Cost is off for this Circle, so no cost shows here. A lead who turns on "Costs per team" in <Link to="/settings" className="underline underline-offset-4 hover:text-foreground">Settings</Link> sees this month's cost, break-even hours and the return, for teams of {v.floor} people or more.
              </p>
            ) : v.cost ? <CostTile c={v.cost} share={costs.share} onShare={setShare} scope={unit?.label} /> : (
              <p className="rounded-lg border p-4 text-sm" data-testid="cost-none">
                No costs typed yet. Type each team's seats, credits, training and hourly cost below.
              </p>
            )}
            {state.settings.costs && (
              <div className="mt-4">
                <CostForm rows={costRows} title={unit ? `Costs for ${unit.label}, this month` : "Costs per team, this month"} costs={state.costs} onCosts={setCosts} noProfiles={noProfiles} floor={v.floor} metrics={state.metrics} />
              </div>
            )}
          </Section>

          {!d && (
            <section aria-labelledby="kit-h" className="space-y-2 rounded-lg border p-4 text-sm print:hidden">
              <h2 id="kit-h" className="text-base font-semibold tracking-tight">Make the delivery file</h2>
              <p>Your AI agent makes it with the delivery kit, from Azure DevOps or GitHub. It has teams and weeks in it, no names. Then load it in <Link to="/files" state={{ section: "delivery" }} className="underline underline-offset-4 hover:text-foreground">Files & data</Link>.</p>
              <KitDownload />
            </section>
          )}

          <section aria-labelledby="value-privacy-h" className="space-y-2 rounded-lg border bg-card p-4 break-inside-avoid">
            <h2 id="value-privacy-h" className="flex items-center gap-2 text-base font-semibold tracking-tight"><ShieldCheck className="size-4" aria-hidden="true" />Who sees what</h2>
            <ul className="list-disc space-y-1 pl-5 text-sm">
              <li>{`Totals for ${unit ? "this team" : "every team together"}, never one person, and nothing under ${v.floor} people.`}</li>
              <li>Phases and usage are signals to help, never targets.</li>
              <li>Files stay in this browser tab. Nothing leaves it unless you save a team pack or export this page.</li>
            </ul>
          </section>
        </>
      )}

      {!blank && (
        <div className="space-y-2 print:hidden">
          <Button onClick={exportPage}><Printer aria-hidden="true" />Export one page</Button>
          <p className="text-sm text-muted-foreground">"Export one page" opens your browser's print window: pick "Save as PDF" to keep it or send it on.</p>
        </div>
      )}
      <BoardLinks current="value" />
      <p className="hidden text-xs text-muted-foreground print:block">{`From Copilot Value Hub, ${day(new Date().toISOString().slice(0, 10))}. Numbers come from the files loaded in that browser tab.`}</p>
    </div>
  );
}
