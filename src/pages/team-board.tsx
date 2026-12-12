import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, PlayCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { boardById } from "@/data/boards";
import { addDemo, hasDemo, nothingLoaded, removeDemo } from "@/data/demo";
import { combinedNote } from "@/data/floors";
import { reviewAndSize, type ReviewAndSize } from "@/data/delivery";
import { DELIVERY_TITLE, DeliveryReview } from "@/features/delivery-tile";
import { cardsFor, redSignals, SIGNAL_RULES, type PlaybookCard } from "@/data/playbook";
import { share, STALE_DAYS, teamBoard, teamChoice, type Funnel, type ReadyForNext } from "@/data/team-board";
import { ConfidenceBadge, HowCalculated } from "@/features/shared";
import { BoardHeader, BoardLinks, DemoBar, SettingsLink } from "@/features/board-frame";
import { Tile } from "@/features/board-tile";
import { MovementTile, NotEnough } from "@/features/movement-tile";
import { useHub } from "@/features/hub-context";
import { sharedResults, type SharedResults } from "@/data/shared-results";
import { countPage, track } from "@/lib/stats";
import { teamAnswers } from "@/data/team-answers";
import { HowPeopleFindIt } from "@/features/team-answers-tiles";

// The team lead's board (step B2, spec "Boards": "How is our adoption journey going, and what is the next step?").
// Usage is a diagnostic signal, never a target (spec section 8, rule 5). Nothing here names or ranks a person.

const DIAGNOSTIC = "Diagnostic signal, not a performance measure.";
const USAGE_FILE = "the GitHub Copilot usage export (NDJSON)";

function day(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;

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

function ReadyTile({ r }: { r: ReadyForNext }) {
  return (
    <Tile id="ready" title="Ready for a next step" kpis={["ADO-03"]} label="Measured"
      intro={`Engaged people whose way of working hasn't moved for a while: their phase is no higher than ${STALE_DAYS} days ago and they started no new feature in the last 60 days. A nudge to show them something new, never a judgement. ${DIAGNOSTIC}`}>
      <p className="text-2xl font-semibold tracking-tight" data-testid="ready">{share(r.ready, r.engaged)} <span className="text-base font-normal">engaged people</span></p>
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
              {c.tip && <p className="text-sm">For developers: the tip "{c.tip}" in Your tips on <Link to="/me" className="text-primary underline underline-offset-4">Where am I with AI?</Link></p>}
              <p className="text-xs text-muted-foreground"><SourceLink card={c} /> · checked {day(c.checked)}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ReviewTile({ r }: { r: ReviewAndSize | null }) {
  return (
    <Tile id="review" title={DELIVERY_TITLE} kpis={["OUT-03", "OUT-04"]} label={r?.review ? "Measured" : undefined}
      intro="Whether review is becoming the bottleneck, next to how big PRs are. From the delivery file: per team and week, merged PRs, lines changed per PR and the hours until someone other than its author first reviews it.">
      <DeliveryReview r={r} who="team" load={<>Load the file in <Link to="/files" state={{ section: "delivery" }} className="underline underline-offset-4 hover:text-foreground">Files & data</Link>.</>} />
    </Tile>
  );
}

/** What people chose to share from "Where am I with AI?" (B3c): counts only, never who (spec section 7, ADR-0010). */
function SharedResultsTile({ s }: { s: SharedResults }) {
  return (
    <Tile id="shared-results" title="Where people say they are" kpis={[]} label="Estimated"
      intro={`From "Where am I with AI?" on each person's own page, only for people who ticked "Share my latest result with my lead" when they saved their profile file. ${s.shared} of ${people(s.members)} in this team shared. Self-reported: a start for a 1:1, not a score.`}>
      {!s.results.length ? (
        <p className="text-sm" data-testid="shared-results-few">Not enough shared yet: counts show once {s.needed} or more people share, so no one answer stands out.</p>
      ) : (
        <>
          <table className="w-full text-sm">
            <caption className="sr-only">People per result from "Where am I with AI?"</caption>
            <thead><tr className="border-b text-left text-xs text-muted-foreground"><th scope="col" className="py-1 font-medium">Result</th><th scope="col" className="py-1 text-right font-medium">People</th></tr></thead>
            <tbody>{s.results.map((x) => <tr key={x.id} className="border-b last:border-0"><th scope="row" className="py-1.5 text-left font-normal">{x.name}</th><td className="py-1.5 text-right tabular-nums">{x.n}</td></tr>)}</tbody>
          </table>
          {s.stages.length > 0 && <p className="text-sm text-muted-foreground">AI Fluency stage: {s.stages.map((x) => `${x.name} ${x.n}`).join(" · ")}</p>}
        </>
      )}
    </Tile>
  );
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
  // The demo opens on a team with a next step, so its first view shows what the board is for (Q2, F10).
  const first = useMemo(() => (!picked && demo && !state.settings.circleTeam.trim()
    ? choice.units.find((u) => cardsFor(redSignals(teamBoard(state, u, choice.floor))).length > 0)?.key
    : undefined) ?? choice.initial, [picked, demo, state, choice]);
  const unit = choice.units.find((u) => u.key === picked) ?? choice.units.find((u) => u.key === first);
  const board = useMemo(() => (unit ? teamBoard(state, unit, choice.floor) : null), [state, unit, choice.floor]);
  const cards = board ? cardsFor(redSignals(board)) : [];
  const delivery = useMemo(() => (unit ? reviewAndSize(state.delivery, unit.teams) : null), [state.delivery, unit]);
  const shared = useMemo(() => (unit ? sharedResults(state.records, unit, choice.floor) : null), [state.records, unit, choice.floor]);
  const answers = useMemo(() => (unit ? teamAnswers(state.records, unit) : null), [state.records, unit]);
  // From "More questions" on `/me`, full width: four numbers, then the team's situation and words. Always drawn: it says what fills it.
  const saying = answers && <div className="lg:col-span-2"><HowPeopleFindIt a={answers} /></div>;
  const tryDemo = () => { commit(addDemo); track("demo-opened"); };
  const note = combinedNote(choice, choice.floor);
  // "Ready for a next step" is drawn only once it has a number; until then the hero says what fills it (DESIGN.md, Layout).
  const readyWaits = !board?.ready ? `Ready for a next step shows once ${STALE_DAYS} days of usage are loaded (now ${board?.daysLoaded ?? 0}). Load older usage exports in Files & data.`
    : !board.ready.ok ? `Ready for a next step shows once ${choice.floor} people in this team are engaged (phase 1 or higher).` : null;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <BoardHeader b={b} />

      {demo && <DemoBar what="teams and people" onLeave={() => commit(removeDemo)} />}

      {blank ? (
        <section aria-labelledby="team-empty-h" className="space-y-3 rounded-lg border bg-muted/40 p-5">
          <h2 id="team-empty-h" className="text-lg font-semibold tracking-tight">Nothing is loaded yet</h2>
          <p className="text-sm">This board needs your team's profiles (or a team pack) and {USAGE_FILE}. Everything stays in this browser tab.</p>
          <div className="flex flex-wrap items-center gap-3">
            {/* Same order on every board: your own first step, then the demo (decision 142). */}
            <Button asChild><Link to="/files">Load files</Link></Button>
            <Button variant="secondary" onClick={tryDemo}><PlayCircle aria-hidden="true" />Try the demo</Button>
          </div>
          <p className="text-sm text-muted-foreground">The demo shows invented teams and people, so you can picture this board.</p>
        </section>
      ) : !unit || !board ? (
        <section aria-labelledby="team-few-h" className="space-y-3 rounded-lg border bg-muted/40 p-5">
          <h2 id="team-few-h" className="text-lg font-semibold tracking-tight">No team to show yet</h2>
          <p className="text-sm">
            {choice.people === 0
              ? "Teams come from people's profiles, and none is loaded. Load profiles or a team pack in Files & data."
              : `This board needs at least ${choice.floor} people with a profile (the Circle's "Hide teams with fewer than ${choice.floor} people"); ${people(choice.people)} loaded. `}
            {choice.people > 0 && <>Change in <SettingsLink />.</>}
          </p>
          <Button asChild><Link to="/files">Load files</Link></Button>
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
          {/* First-time note (clueless-user rule; the one-time leader guide went in B5b): how to read every card below. */}
          <p className="max-w-prose text-sm" data-testid="team-how-to-read">
            <span className="font-medium">How to read this board:</span> each number is about the whole team, never one person. Use it to choose what to talk about with your team, not to rate anyone.
            {!state.settings.countLead && <> Your own answers are left out, as set in <SettingsLink />.</>}
          </p>
          {note && <p className="text-sm" data-testid="combined-note">{note.replace(/ Change in Settings\.$/, "")} Change in <SettingsLink />.</p>}

          {board.noUsage ? (
            <section aria-labelledby="no-usage-h" className="space-y-2 rounded-lg border border-amber-700 p-4">
              <h2 id="no-usage-h" className="text-base font-semibold tracking-tight">{state.activity.length ? "No one in this team is in the loaded usage export" : "Load the usage export to fill this board"}</h2>
              <p className="text-sm">Phases, who has started and who is ready for a next step come from {USAGE_FILE}. {state.activity.length ? "Load this team's export, or check in Files & data that its handles or work emails match the profiles." : "Load it in Files & data; it stays in this tab."}</p>
              <Button asChild size="sm"><Link to="/files">Load files</Link></Button>
            </section>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {board.movement && (
                <div className="lg:col-span-2">
                  <MovementTile m={board.movement} floor={choice.floor} hero>
                    {readyWaits && <p className="text-sm" data-testid="hero-missing">{readyWaits}</p>}
                  </MovementTile>
                </div>
              )}
              {board.funnel && <FunnelTile f={board.funnel} floor={choice.floor} />}
              {!readyWaits && <ReadyTile r={board.ready!} />}
              <ReviewTile r={delivery} />
              {/* Not drawn until someone shares: the card would have nothing to show (DESIGN.md, "One hero per board"). */}
              {shared && shared.shared > 0 && <SharedResultsTile s={shared} />}
              {saying}
            </div>
          )}
          {board.noUsage && <div className="grid gap-4 lg:grid-cols-2"><ReviewTile r={delivery} />{shared && shared.shared > 0 && <SharedResultsTile s={shared} />}{saying}</div>}

          {/* Cost lives on `/value` (ADR-0040; spec: `/team` shows no cost). With cost on, the lead gets there in one step, with this team picked. */}
          {state.settings.costs && (
            <section aria-labelledby="team-costs-h" className="space-y-2 rounded-lg border bg-card p-4" data-testid="team-costs">
              <h2 id="team-costs-h" className="text-base font-semibold tracking-tight">This team's costs</h2>
              <p className="text-sm text-muted-foreground">"Costs per team" is on for this Circle. Cost and return are on Is AI paying off?, next to what the team brings back.</p>
              <Button asChild variant="outline" size="sm"><Link to="/value" state={{ team: unit.key }}>{unit.combined ? "Type these teams' costs and see their return" : `Type ${unit.label}'s costs and see its return`}</Link></Button>
            </section>
          )}

          <Playbook cards={cards} />
        </>
      )}

      <BoardLinks current="team" />
    </div>
  );
}
