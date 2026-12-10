import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Download, ExternalLink, FolderOpen, PlayCircle, Settings } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { boardById } from "@/data/boards";
import { addDemo, hasDemo, nothingLoaded, removeDemo } from "@/data/demo";
import { combinedNote } from "@/data/floors";
import { MIN_MERGED_PRS, reviewAndSize, type ReviewAndSize } from "@/data/delivery";
import { PHASE_MEANING, PHASE_NAMES, type Phase } from "@/data/phases";
import { cardsFor, redSignals, SIGNAL_RULES, type PlaybookCard } from "@/data/playbook";
import { share, STALE_DAYS, teamBoard, teamChoice, type Funnel, type Movement, type ReadyForNext } from "@/data/team-board";
import { ConfidenceBadge, HowCalculated } from "@/features/shared";
import { useHub } from "@/features/hub-context";
import { countPage, track } from "@/lib/stats";

// The team lead's board (step B2, spec "Boards": "How is our adoption journey going, and what is the next step?").
// Usage is a diagnostic signal, never a target (spec section 8, rule 5). Nothing here names or ranks a person.

const DIAGNOSTIC = "Diagnostic signal, not a performance measure.";
const USAGE_FILE = "the GitHub Copilot usage export (NDJSON)";

function day(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;
const phaseName = (p: Phase | null | undefined) => (p === null || p === undefined ? "no phase" : `${PHASE_NAMES[p]} (phase ${p})`);

function ConfidenceLabel({ children }: { children: string }) {
  return <Badge variant="outline" title="How sure this number is: Solid comes straight from a file, Measured is worked out from it.">{children}</Badge>;
}

/** One tile: title, a line on what it shows and which file fills it, then the numbers. */
function Tile({ id, title, kpis, label, intro, children }: { id: string; title: string; kpis: string[]; label?: string; intro: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby={`${id}-h`} className="space-y-3 rounded-lg border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 id={`${id}-h`} className="text-base font-semibold tracking-tight">{title}</h2>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {label && <ConfidenceLabel>{label}</ConfidenceLabel>}
          {kpis.map((k) => <Link key={k} to={{ pathname: "/reference", search: `?kpi=${k}` }} className="underline underline-offset-4 hover:text-foreground">{k}</Link>)}
        </div>
      </div>
      <p className="text-sm text-muted-foreground">{intro}</p>
      {children}
    </section>
  );
}

/** A count under N: says what is missing and never prints the count itself (AT-02, PR #51 review round 2). */
function NotEnough({ floor, what }: { floor: number; what: string }) {
  return <p className="text-sm"><span className="font-medium">Not enough data.</span> {`Fewer than ${floor} ${what}. Numbers show from ${floor} (the Circle's "Hide teams with fewer than ${floor} people"). Change in Settings.`}</p>;
}

function MovementTile({ m, floor }: { m: Movement; floor: number }) {
  const [github, setGithub] = useState(false);
  const b = m.baseline;
  return (
    <Tile id="movement" title="Movement between phases" kpis={["DEP-01"]} label="Solid"
      intro={`How much work people hand to AI, from 0 Not engaged to 4 Orchestrate, now (${day(m.windowStart)} to ${day(m.windowEnd)}) against the team's baseline. People with Copilot use in those 28 days; the funnel below counts the others. ${DIAGNOSTIC}`}>
      {!m.people.ok ? <NotEnough floor={floor} what="people in this team used Copilot in the 28 days" /> : (
        <>
          <div className="space-y-1">
            <p className="text-2xl font-semibold tracking-tight" data-testid="movement-headline">
              {b ? (b.median !== null && m.median !== null && m.median !== b.median
                ? `Median phase: ${PHASE_NAMES[b.median]} at baseline, ${PHASE_NAMES[m.median]} now`
                : `Median phase: still ${phaseName(m.median)}`) : `Median phase: ${phaseName(m.median)}`}
            </p>
            <p className="text-sm">
              {b
                ? `Pair or higher (phase 2+): ${m.pairUp.baseline ?? "–"} of ${b.people} at baseline, ${m.pairUp.now} of ${m.people.n} now.`
                : `Pair or higher (phase 2+): ${m.pairUp.now} of ${m.people.n} now.`}
              <ConfidenceBadge n={m.people.n} />
            </p>
            <p className="text-sm text-muted-foreground">
              {b ? `Baseline: ${day(b.start)} to ${day(b.end)}, set when this team's usage was first loaded.`
                : m.missingBaseline.length ? `No baseline yet for ${m.missingBaseline.join(", ")}: a team gets one when its usage is first loaded with at least ${floor} people in it. Until then this tile shows levels only.`
                  : "No baseline yet."}
            </p>
          </div>
          <Table className="table-fixed">
            <caption className="sr-only">People in each phase, at baseline and now</caption>
            <TableHeader>
              <TableRow><TableHead scope="col" className="w-2/5">Phase</TableHead><TableHead scope="col" className="text-right">At baseline</TableHead><TableHead scope="col" className="text-right">Now</TableHead><TableHead scope="col" className="text-right">Change</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {m.rows.map((r) => {
                const diff = r.baseline === null ? null : r.now - r.baseline;
                return (
                  <TableRow key={r.phase}>
                    <TableCell className="whitespace-normal"><span className="font-medium">{r.phase} {PHASE_NAMES[r.phase]}</span><span className="block text-xs text-muted-foreground">{PHASE_MEANING[r.phase]}</span></TableCell>
                    <TableCell className="text-right tabular-nums">{r.baseline ?? "–"}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.now}</TableCell>
                    <TableCell className="text-right tabular-nums">{diff === null ? "–" : diff > 0 ? `+${diff}` : diff}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <p className="text-xs text-muted-foreground">Numbers are people. "–": no baseline yet. Each person counts once, at the highest phase in any tool (tools: GitHub Copilot).</p>
          <div className="flex items-center gap-2">
            <Switch id="gh-terms" checked={github} onCheckedChange={setGithub} />
            <Label htmlFor="gh-terms">Show in GitHub's terms</Label>
          </div>
          {github && (
            <div className="space-y-2" data-testid="github-terms">
              <Table className="table-fixed">
                <caption className="sr-only">The same people by GitHub's own label</caption>
                <TableHeader><TableRow><TableHead scope="col" className="w-3/4">GitHub's label</TableHead><TableHead scope="col" className="text-right">Now</TableHead></TableRow></TableHeader>
                <TableBody>
                  {m.github.map((g) => <TableRow key={g.label}><TableCell className="whitespace-normal">{g.label}</TableCell><TableCell className="text-right tabular-nums">{g.n}</TableCell></TableRow>)}
                </TableBody>
              </Table>
              <p className="text-xs text-muted-foreground">
                The label each person's export carries on their latest day{m.mapping ? `, compared with ${m.mapping}` : ""}. GitHub leaves chat out of its phases and counts agent mode in chat as chat, so the two scales can differ: {m.mismatches === 0 ? "here they agree for everyone." : `here they differ for ${people(m.mismatches)}, and this board keeps its own phase.`} GitHub's dashboard counts everyone active at any point in the 28 days, so compare with the export, not the dashboard.
              </p>
            </div>
          )}
        </>
      )}
      <HowCalculated>
        <li>A person's phase is the highest mode they used on 2 or more days in the 28 days: 1 completions or chat, 2 agent edits in the editor, 3 one kind of agent (Copilot CLI, the cloud agent or code review), 4 several kinds or the Copilot app.</li>
        <li>The median is the middle person's phase; phases are never averaged.</li>
        <li>The baseline is the team's first 28 days of usage loaded, or its latest 28 days when too few people are in the first ones. It travels in the team pack.</li>
        <li><Link to={{ pathname: "/reference", search: "?kpi=DEP-01" }} className="underline underline-offset-4">DEP-01 on the Reference page</Link></li>
      </HowCalculated>
    </Tile>
  );
}

function FunnelTile({ f, floor }: { f: Funnel; floor: number }) {
  const steps: { label: string; n: number; hint: string }[] = [
    { label: "People in the team", n: f.members, hint: "Everyone with a profile in this team." },
    { label: "Used Copilot", n: f.active, hint: "On at least one day in the 28 days." },
    { label: "Engaged", n: f.engaged, hint: "Phase 1 or higher: used a Copilot feature on 2 or more days." },
    { label: "Hand work to agents", n: f.delegating, hint: "Phase 3 or higher: Delegate or Orchestrate." },
  ];
  return (
    <Tile id="funnel" title="Who has started" kpis={["ADO-01"]} label="Solid" intro={`Where people are on the way in, out of everyone in the team. From ${USAGE_FILE} and the team's profiles. ${DIAGNOSTIC}`}>
      {!f.ok ? <><p className="text-sm">{people(f.members)} in the team.</p><NotEnough floor={floor} what="people in this team used Copilot in the 28 days" /></> : (
        <>
          <p className="text-2xl font-semibold tracking-tight" data-testid="not-started">{f.notStarted === 0 ? "Everyone has started" : `${people(f.notStarted)} with access ${f.notStarted === 1 ? "hasn't" : "haven't"} started yet`}</p>
          <ol className="space-y-2">
            {steps.map((s) => (
              <li key={s.label} className="space-y-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm"><span className="font-medium">{s.label}</span><span className="tabular-nums">{s === steps[0] ? people(s.n) : share(s.n, f.members)}</span></div>
                <div className="h-2 rounded-full bg-muted" aria-hidden="true"><div className="h-2 rounded-full bg-[var(--viz-1)]" style={{ width: `${f.members ? Math.round((s.n / f.members) * 100) : 0}%` }} /></div>
                <p className="text-xs text-muted-foreground">{s.hint}</p>
              </li>
            ))}
          </ol>
        </>
      )}
      <ConfidenceBadge n={f.members} />
    </Tile>
  );
}

function ReadyTile({ r, daysLoaded, floor }: { r: ReadyForNext | null; daysLoaded: number; floor: number }) {
  return (
    <Tile id="ready" title="Ready for a next step" kpis={["ADO-03"]} label="Measured"
      intro={`Engaged people whose way of working hasn't moved for a while: their phase is no higher than ${STALE_DAYS} days ago and they started no new feature in the last 60 days. A nudge to show them something new, never a judgement. ${DIAGNOSTIC}`}>
      {!r ? <p className="text-sm"><span className="font-medium">Needs {STALE_DAYS} days of usage.</span> {`Loaded: ${daysLoaded} ${daysLoaded === 1 ? "day" : "days"}. Load older usage exports too, in Files and data.`}</p>
        : !r.ok ? <NotEnough floor={floor} what="people in this team are engaged (phase 1 or higher)" />
          : <p className="text-2xl font-semibold tracking-tight" data-testid="ready">{share(r.ready, r.engaged)} <span className="text-base font-normal">engaged people</span></p>}
      <HowCalculated>
        <li>Compares each engaged person's phase in the first 28 of the last {STALE_DAYS} days with the last 28, and the features they used in the last 60 days with the 30 before.</li>
        <li>Each person sees only their own nudge, on their own board. This board shows the share only.</li>
      </HowCalculated>
    </Tile>
  );
}

function SourceLink({ card }: { card: PlaybookCard }) {
  const cls = "inline-flex items-center gap-1 underline underline-offset-4 hover:text-foreground";
  return "url" in card.source
    ? <a href={card.source.url} target="_blank" rel="noopener noreferrer" className={cls}>{card.source.label}<ExternalLink className="size-3" aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a>
    : <Link to={card.source.to} className={cls}>{card.source.label}</Link>;
}

function Playbook({ cards }: { cards: PlaybookCard[] }) {
  return (
    <section aria-labelledby="playbook-h" className="space-y-3">
      <h2 id="playbook-h" className="text-lg font-semibold tracking-tight">Next steps for the team</h2>
      <p className="text-sm text-muted-foreground">A card shows for each signal above that needs attention. None of them is a usage target.</p>
      {cards.length === 0 ? <p className="text-sm" data-testid="no-signals">No signal needs attention right now.</p> : (
        <ul className="grid gap-3 md:grid-cols-2">
          {cards.map((c) => (
            <li key={c.id} className="space-y-2 rounded-lg border border-amber-700 p-4" data-testid="playbook-card">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold">{c.title}</h3>
                {c.from === "github" && <Badge variant="outline">From GitHub</Badge>}
              </div>
              <p className="text-sm text-amber-900 dark:text-amber-200"><span className="font-medium">Why this shows:</span> {SIGNAL_RULES[c.signal]}</p>
              <ol className="list-decimal space-y-1 pl-5 text-sm">{c.steps.map((s) => <li key={s}>{s}</li>)}</ol>
              {c.tip && <p className="text-sm">For developers: the tip "{c.tip}" in Profile & tips.</p>}
              <p className="text-xs text-muted-foreground"><SourceLink card={c} /> · checked {day(c.checked)}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const hours = (h: number) => (h < 10 ? `${Math.round(h * 10) / 10}` : `${Math.round(h)}`) + (h === 1 ? " hour" : " hours");
const lines = (n: number) => `${Math.round(n)} ${Math.round(n) === 1 ? "line" : "lines"}`;
const sunday = (monday: string) => new Date(Date.parse(`${monday}T00:00:00Z`) + 6 * 86_400_000).toISOString().slice(0, 10);
const KIT = `${import.meta.env.BASE_URL}delivery-kit/`;

/** Where the delivery file comes from: the kit's files, offered on the tile it fills (consistency rule, 9 Dec). */
function GetDeliveryFile() {
  const file = (href: string, label: string) => (
    <a href={`${KIT}${href}`} download className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-foreground"><Download className="size-3" aria-hidden="true" />{label}</a>
  );
  return (
    <div className="space-y-3 text-sm" data-testid="delivery-kit">
      <p className="font-medium">Make the delivery file with your AI agent (GitHub Copilot or Claude Code)</p>
      <ol className="list-decimal space-y-2 pl-5">
        <li>
          <Button asChild variant="outline" size="sm"><a href={`${KIT}delivery-data.zip`} download><Download aria-hidden="true" />Download the kit</a></Button>
          <span className="mt-1 block">Unzip it into your skills folder:</span>
          <code className="mt-1 block w-fit rounded bg-muted px-2 py-1 font-mono text-xs">unzip ~/Downloads/delivery-data.zip -d ~/.copilot/skills/</code>
          <span className="mt-1 block text-xs text-muted-foreground">For Claude Code: <code>~/.claude/skills/</code></span>
        </li>
        <li>Ask your agent: "make my delivery file". It asks where your code is and which team owns what, then counts on your computer with your own sign-in. Other ways to ask, tips and answers to common questions are in the kit's README.</li>
        <li>Load the file in <Link to="/explore" state={{ tab: "data" }} className="underline underline-offset-4 hover:text-foreground">Files and data</Link>. It holds counts per team and week, no names.</li>
      </ol>
      <p className="text-xs text-muted-foreground">No agent? Fill the {file("delivery-template.csv", "delivery file template")} by hand, one row per team and week.</p>
    </div>
  );
}

function ReviewTile({ r }: { r: ReviewAndSize | null }) {
  return (
    <Tile id="review" title="Time to first review, with PR size" kpis={["OUT-03", "OUT-04"]} label={r?.review ? "Measured" : undefined}
      intro="Whether review is becoming the bottleneck, next to how big PRs are. From the delivery file: per team and week, merged PRs, lines changed per PR and the hours until someone other than its author first reviews it.">
      {!r ? <><p className="text-sm font-medium">No delivery data for this team yet.</p><GetDeliveryFile /></>
        : r.missing.length ? (
          <div className="space-y-2" data-testid="delivery-incomplete">
            <p className="text-sm"><span className="font-medium">Not enough data.</span> {`No delivery data in these 4 weeks for ${r.missing.join(", ")}. The teams in this row show together or not at all, so no small team can be picked out. Load a delivery file that covers every team in the row.`}</p>
            <GetDeliveryFile />
          </div>
        ) : (
        <>
          <p className="text-sm text-muted-foreground">{`4 weeks, ${day(r.from)} to ${day(sunday(r.to))}: ${r.prs === null ? "no merged PR count in the file" : `${r.prs} merged ${r.prs === 1 ? "PR" : "PRs"}`}.`}</p>
          <dl className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1" data-testid="first-review">
              <dt className="text-sm font-medium">Time to first review</dt>
              {r.review ? (
                <dd><span className="text-2xl font-semibold tracking-tight">{hours(r.review.median)}</span> <span className="text-sm">median</span>
                  {r.review.p90 !== null && <span className="block text-sm text-muted-foreground">{`1 PR in 10 waits ${hours(r.review.p90)} or more (p90).`}</span>}</dd>
              ) : r.fewPrs ? (
                <dd className="text-sm"><span className="font-medium">Not enough data.</span> {`Fewer than ${MIN_MERGED_PRS} merged PRs in the 4 weeks: a median of so few says little.`}</dd>
              ) : <dd className="text-sm">No review times in the file.</dd>}
            </div>
            <div className="space-y-1" data-testid="pr-size">
              <dt className="text-sm font-medium">PR size <Badge variant="outline" className="ml-1 align-middle">Solid</Badge></dt>
              {r.size ? (
                <dd><span className="text-2xl font-semibold tracking-tight">{lines(r.size.median)}</span> <span className="text-sm">changed, median</span>
                  {r.size.p90 !== null && <span className="block text-sm text-muted-foreground">{`1 PR in 10 changes ${lines(r.size.p90)} or more (p90).`}</span>}</dd>
              ) : <dd className="text-sm">No PR sizes in the file.</dd>}
            </div>
          </dl>
        </>
      )}
      <HowCalculated>
        <li>The latest 4 weeks of the team's rows in the delivery file. Each number is the median of the weekly values: the typical week.</li>
        <li>Time to first review counts from when a PR is opened for review until someone other than its author first reviews it: on GitHub, a submitted review; on Azure DevOps, a comment or a vote. Bots don't count on GitHub.</li>
        <li>PR size is lines added plus lines deleted.</li>
        <li>{`Review times show from ${MIN_MERGED_PRS} merged PRs in the 4 weeks.`}</li>
        {r && <li><GetDeliveryFile /></li>}
      </HowCalculated>
    </Tile>
  );
}

function NoData({ id, title, kpis, children }: { id: string; title: string; kpis: string[]; children: ReactNode }) {
  return <Tile id={id} title={title} kpis={kpis} intro={children}><p className="text-sm font-medium">No data loaded for this yet.</p></Tile>;
}

/** `/team`: how the team's journey with AI is going, and the next step (ADR-0038, ADR-0043, ADR-0044). */
export function TeamBoardPage() {
  const b = boardById("team");
  const { state, commit } = useHub();
  useEffect(() => { countPage("team"); }, []);
  const blank = nothingLoaded(state) && state.activity.length === 0;
  const demo = hasDemo(state);
  const choice = useMemo(() => teamChoice({ records: state.records, settings: state.settings }), [state.records, state.settings]);
  const [picked, setPicked] = useState<string | undefined>();
  const unit = choice.units.find((u) => u.key === picked) ?? choice.units.find((u) => u.key === choice.initial);
  const board = useMemo(() => (unit ? teamBoard(state, unit, choice.floor) : null), [state, unit, choice.floor]);
  const cards = board ? cardsFor(redSignals(board)) : [];
  const delivery = useMemo(() => (unit ? reviewAndSize(state.delivery, unit.teams) : null), [state.delivery, unit]);
  const tryDemo = () => { commit(addDemo); track("demo-opened"); };
  const note = combinedNote(choice, choice.floor);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">{b.audience}</p>
        <h1 tabIndex={-1} className="text-2xl font-semibold tracking-tight outline-none">{b.question}</h1>
        <p className="text-muted-foreground">{b.opensOn}</p>
      </div>

      {demo && (
        <section aria-label="Demo" className="flex flex-wrap items-center gap-3 rounded-md border border-primary/50 bg-accent/60 px-4 py-3 text-sm">
          <PlayCircle className="size-4 shrink-0 text-primary" aria-hidden="true" />
          <p className="flex-1"><span className="font-medium">Demo.</span> These teams and people are invented. Anything you add yourself stays when you leave the demo.</p>
          <Button variant="ghost" size="sm" onClick={() => commit(removeDemo)}>Leave the demo</Button>
        </section>
      )}

      {blank ? (
        <section aria-labelledby="team-empty-h" className="space-y-3 rounded-lg border p-5">
          <h2 id="team-empty-h" className="text-lg font-semibold tracking-tight">Nothing is loaded yet</h2>
          <p className="text-sm">This board needs your team's profiles (or a team pack) and {USAGE_FILE}. Everything stays in this browser tab.</p>
          <div className="flex flex-wrap items-center gap-3">
            {/* Same order on every board: your own first step, then the demo (decision 142). */}
            <Button asChild><Link to="/explore" state={{ tab: "data" }}>Load your own files</Link></Button>
            <Button variant="secondary" onClick={tryDemo}><PlayCircle aria-hidden="true" />Try the demo</Button>
          </div>
          <p className="text-sm text-muted-foreground">The demo shows invented teams and people, so you can picture this board.</p>
        </section>
      ) : !unit || !board ? (
        <section aria-labelledby="team-few-h" className="space-y-3 rounded-lg border p-5">
          <h2 id="team-few-h" className="text-lg font-semibold tracking-tight">No team to show yet</h2>
          <p className="text-sm">
            {choice.people === 0
              ? "Teams come from people's profiles, and none is loaded. Load profiles or a team pack in Files and data."
              : `This board needs at least ${choice.floor} people with a profile (the Circle's "Hide teams with fewer than ${choice.floor} people"); ${people(choice.people)} loaded. Change in Settings.`}
          </p>
          <Button asChild><Link to="/explore" state={{ tab: "data" }}>Load your own files</Link></Button>
        </section>
      ) : (
        <>
          <div className="flex flex-wrap items-end gap-4">
            {choice.units.length > 1 && (
              <div className="grid gap-1">
                <Label htmlFor="team-pick" className="text-xs text-muted-foreground">Team</Label>
                <Select value={unit.key} onValueChange={setPicked}>
                  <SelectTrigger id="team-pick" size="sm" className="min-w-56" aria-label="Team"><SelectValue /></SelectTrigger>
                  <SelectContent>{choice.units.map((u) => <SelectItem key={u.key} value={u.key}>{u.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            )}
            <p className="text-sm text-muted-foreground">
              {unit.combined ? `${unit.teams.join(", ")} · ` : ""}{people(unit.n)} with a profile{board.movement ? ` · usage ${day(board.movement.windowStart)} to ${day(board.movement.windowEnd)}` : ""}
            </p>
          </div>
          {note && <p className="text-sm" data-testid="combined-note">{note}</p>}

          {board.noUsage ? (
            <section aria-labelledby="no-usage-h" className="space-y-2 rounded-lg border border-amber-700 p-4">
              <h2 id="no-usage-h" className="text-base font-semibold tracking-tight">{state.activity.length ? "No one in this team is in the loaded usage export" : "Load the usage export to fill this board"}</h2>
              <p className="text-sm">Movement between phases, who has started and who is ready for a next step come from {USAGE_FILE}. {state.activity.length ? "Load this team's export, or check in Files and data that its handles or work emails match the profiles." : "Load it in Files and data; it stays in this tab."}</p>
              <Button asChild size="sm"><Link to="/explore" state={{ tab: "data" }}>Load your own files</Link></Button>
            </section>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="lg:col-span-2">{board.movement && <MovementTile m={board.movement} floor={choice.floor} />}</div>
              {board.funnel && <FunnelTile f={board.funnel} floor={choice.floor} />}
              <ReadyTile r={board.ready} daysLoaded={board.daysLoaded} floor={choice.floor} />
            </div>
          )}

          <div className="grid gap-4 lg:grid-cols-2">
            <ReviewTile r={delivery} />
            <NoData id="community" title="Reuse and community" kpis={["EXP-05"]}>
              Shared skills or instruction files that 2 or more teams reuse, active champions and demos held. These come from a short file the Circle keeps, which a later step adds.
            </NoData>
          </div>

          <Playbook cards={cards} />
        </>
      )}

      <nav aria-label="More" className="flex flex-wrap gap-3">
        <Button variant="outline" asChild><Link to="/reference"><BookOpen aria-hidden="true" />Reference</Link></Button>
        <Button variant="outline" asChild><Link to="/explore" state={{ tab: "data" }}><FolderOpen aria-hidden="true" />Files and data</Link></Button>
        <Button variant="outline" asChild><Link to="/explore" state={{ tab: "settings" }}><Settings aria-hidden="true" />Settings</Link></Button>
        <Button variant="ghost" asChild><Link to="/">Ask another question</Link></Button>
      </nav>
    </div>
  );
}
