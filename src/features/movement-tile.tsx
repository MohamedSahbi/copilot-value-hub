// DEP-01 "Phases: how much work people hand to AI": the same card on `/team` (one team) and `/value` (every team), so both boards
// read the same (B3a). Usage is a diagnostic signal, never a target (spec section 8, rule 5).
import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PHASE_MEANING, PHASE_NAMES, type Phase } from "@/data/phases";
import type { Movement } from "@/data/team-board";
import { Tile } from "@/features/board-tile";
import { SettingsLink } from "@/features/board-frame";
import { ConfidenceBadge, HowCalculated } from "@/features/shared";

const DIAGNOSTIC = "Diagnostic signal, not a performance measure.";

function day(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;
const phaseName = (p: Phase | null | undefined) => (p === null || p === undefined ? "no phase" : `${PHASE_NAMES[p]} (phase ${p})`);

/** A count under N: says what is missing and never prints the count itself (AT-02, PR #51 review round 2). */
export function NotEnough({ floor, what }: { floor: number; what: string }) {
  return <p className="text-sm"><span className="font-medium">Not enough data.</span> {`Fewer than ${floor} ${what}. Numbers show from ${floor} (the Circle's "Hide teams with fewer than ${floor} people").`} Change in <SettingsLink />.</p>;
}

/**
 * `every`: the card on `/value`, for every team in the Circle together; the baseline is the sum of the teams' own.
 * `hero`: the board's answer card (`/team`); `children` go at its end, such as the line on what still fills the board.
 */
export function MovementTile({ m, floor, every, hero, children }: { m: Movement; floor: number; every?: boolean; hero?: boolean; children?: ReactNode }) {
  const who = every ? "every team together" : "this team";
  const [github, setGithub] = useState(false);
  const b = m.baseline;
  return (
    <Tile id="movement" hero={hero} title="Phases: how much work people hand to AI" kpis={["DEP-01"]} label="Solid"
      intro={`From 0 Not engaged to 4 Orchestrate, now (${day(m.windowStart)} to ${day(m.windowEnd)}) against ${every ? "the starting point for every team together" : "the team's baseline"}. People with Copilot use in those 28 days${every ? "" : "; the funnel below counts the others"}. ${DIAGNOSTIC}`}>
      {!m.people.ok ? <NotEnough floor={floor} what={`people in ${who} used Copilot in the 28 days`} /> : (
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
              {b ? (every ? `Baseline: ${day(b.start)} to ${day(b.end)}, the first 28 days of usage loaded for these teams.` : `Baseline: ${day(b.start)} to ${day(b.end)}, set when this team's usage was first loaded.`)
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
      {children}
      <HowCalculated>
        <li>A person's phase is the highest mode they used on 2 or more days in the 28 days: 1 completions or chat, 2 agent edits in the editor, 3 one kind of agent (Copilot CLI, the cloud agent or code review), 4 several kinds or the Copilot app.</li>
        <li>The median is the middle person's phase; phases are never averaged.</li>
        <li>The baseline is the team's first 28 days of usage loaded, or its latest 28 days when too few people are in the first ones. It travels in the team pack.</li>
        <li><Link to={{ pathname: "/reference", search: "?kpi=DEP-01" }} className="underline underline-offset-4">DEP-01 on the Reference page</Link></li>
      </HowCalculated>
    </Tile>
  );
}

