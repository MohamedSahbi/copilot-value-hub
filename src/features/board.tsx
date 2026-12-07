import { useMemo, useState } from "react";
import { DEF } from "@/data/definitions";
import { Lightbulb, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/states";
import { cn } from "@/lib/utils";
import {
  LEVEL_TONE, PILLARS, PILLAR_TIPS, QUESTIONS, ROLES,
  averageScores, contextKnown, enabledPillars, levelOf, lowContext, overall, scoreResponse,
  type Audience, type HubSettings, type Response,
} from "@/data/assessment";
import { metricFor, type UserMetric } from "@/data/usage";
import { boardFloor, isDepartmentView, voiceAuthor, voiceVisible } from "@/data/floors";
import { ConfidenceBadge, FilterSelect, HowCalculated, LevelBadge, PillarRadar } from "@/features/shared";
import { ALL } from "@/features/util";
import { TeamFluencyPanel } from "@/features/fluency-view";

/** `reports`: how many of the lead's direct reports shared, when the lead listed them (ADR-0033). `leadLeftOut`: the lead's own profile is not counted. */
/** `onDemo`: offered on the empty board, so anyone can see a filled one first (left out while the demo is on). */
export function Board({ records, metrics, settings, onOpenProfile, reports, leadLeftOut = false, onDemo }: {
  records: Response[]; metrics: UserMetric[]; settings: HubSettings; onOpenProfile: (id: string) => void; onDemo?: () => void;
  reports?: { shared: number; total: number }; leadLeftOut?: boolean;
}) {
  const [dept, setDept] = useState(ALL);
  const [team, setTeam] = useState(ALL);
  const [role, setRole] = useState(ALL);
  const [viewAs, setViewAs] = useState<Audience>("lead");
  const pillars = enabledPillars(settings);
  const shownPillars = PILLARS.filter((p) => pillars.includes(p.id));
  const useMetrics = settings.enabled.metrics && metrics.length > 0;

  const teamSize = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of records) m.set(r.team, (m.get(r.team) ?? 0) + 1);
    return m;
  }, [records]);
  // Smallest group shown, set per Circle (ADR-0032). "Several teams" comes from every loaded profile,
  // not the filters, so choosing one small team can't lower the floor.
  const teamLevel = settings.visibility === "team";
  const floor = boardFloor(settings, records, role !== ALL);
  const deptView = isDepartmentView(records);
  const departments = useMemo(() => [...new Set(records.map((r) => r.department))].sort(), [records]);
  // Teams under the floor are not offered in the Team filter either.
  const teams = useMemo(() => [...new Set(records.filter((r) => (dept === ALL || r.department === dept) && (teamSize.get(r.team) ?? 0) >= floor).map((r) => r.team))].sort(), [records, dept, teamSize, floor]);
  // A role filter can raise the floor and take the chosen team out of the list: then show all teams.
  const teamSel = team === ALL || teams.includes(team) ? team : ALL;
  const filtered = records.filter((r) => (dept === ALL || r.department === dept) && (teamSel === ALL || r.team === teamSel) && (role === ALL || r.role === role));
  const scored = filtered.map((r) => ({ r, s: scoreResponse(r, pillars, settings.mindsetQuestions) }));
  const avg = averageScores(scored.map((x) => x.s));
  const orgAvg = averageScores(records.map((r) => scoreResponse(r, pillars, settings.mindsetQuestions)));
  const allTeams = [...new Set(filtered.map((r) => r.team))].sort();
  const teamRows = allTeams.map((t) => {
    const members = scored.filter((x) => x.r.team === t);
    const active = members.filter((m) => (metricFor(metrics, m.r.handle)?.activeDays ?? 0) > 0).length;
    return { team: t, dept: members[0].r.department, n: members.length, active, s: averageScores(members.map((m) => m.s)) };
  });
  const visibleRows = teamRows.filter((t) => t.n >= floor);
  const hiddenTeams = teamRows.length - visibleRows.length;
  const priorities = shownPillars.filter((p) => avg[p.id] !== undefined)
    .map((p) => ({ p, score: avg[p.id]!, below: scored.filter((x) => (x.s[p.id] ?? 100) < 60).length }))
    .sort((a, b) => a.score - b.score).slice(0, 3);
  const needCounts = (QUESTIONS.find((q) => q.id === "needs")?.options ?? [])
    .map((o) => ({ label: o.label, n: filtered.filter((r) => (r.answers.needs as string[] | undefined)?.includes(o.value)).length }))
    .filter((x) => x.n > 0).sort((a, b) => b.n - a.n);
  const fluencyQs = QUESTIONS.filter((q) => q.section === "AI fluency" && q.pillar);
  const stages = ["skeptic", "explorer", "collaborator", "strategist"];
  const stageTone = ["bg-red-700", "bg-amber-700", "bg-sky-700", "bg-green-700"];
  const timeQ = QUESTIONS.find((q) => q.id === "d1")!;
  const ctxQs = QUESTIONS.filter((q) => q.section === "Work context");
  const ctxKnown = filtered.filter(contextKnown);
  const ctxLow = ctxKnown.filter(lowContext).length;
  const voiceSource = filtered.filter((r) => voiceVisible(r, teamSize.get(r.team) ?? 0, filtered, floor, teamLevel, role !== ALL));
  const hiddenVoices = filtered.length - voiceSource.length;
  const voices = voiceSource.flatMap((r) => [
    r.answers.win ? { kind: "Win", text: String(r.answers.win), who: voiceAuthor(r, records, floor, teamLevel) } : null,
    r.answers.pain ? { kind: "Frustration", text: String(r.answers.pain), who: voiceAuthor(r, records, floor, teamLevel) } : null,
  ]).filter((v): v is { kind: string; text: string; who: string } => !!v);

  const circleNote = (reports || leadLeftOut) && (
    <p className="text-sm text-muted-foreground" data-testid="circle-count">
      {reports && <><span className="font-medium text-foreground">{reports.shared} of {reports.total}</span> direct {reports.total === 1 ? "report" : "reports"} shared. </>}
      {leadLeftOut && "Your own answers are left out of these averages (Settings, Your Circle)."}
    </p>
  );

  if (records.length === 0) {
    return <div className="space-y-3">{circleNote}<EmptyState icon={UserRound} title="No self-assessments yet" description="Fill in the assessment or load profile files to see the board. Or try the demo to see a filled board with invented teams."
      action={onDemo && <Button variant="secondary" onClick={onDemo}>Try the demo</Button>} /></div>;
  }

  return (
    <div className="space-y-6">
      {circleNote}
      <div className="flex flex-wrap items-end gap-3">
        <FilterSelect label="Department" value={dept} onChange={(v) => { setDept(v); setTeam(ALL); }} options={departments} />
        <FilterSelect label="Team" value={teamSel} onChange={setTeam} options={teams} />
        <FilterSelect label="Role" value={role} onChange={setRole} options={[...ROLES]} />
        <div className="grid gap-1">
          <Label className="text-xs text-muted-foreground">Advice for</Label>
          <Select value={viewAs} onValueChange={(v) => setViewAs(v as Audience)}>
            <SelectTrigger size="sm" className="min-w-44" aria-label="Advice for"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="dev">Developers</SelectItem>
              <SelectItem value="lead">Team leads & managers</SelectItem>
              <SelectItem value="exec">Engineering VPs</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="ml-auto flex items-center gap-2 text-sm text-muted-foreground">
          {/* Under the floor nothing about the selection is shown, not even its overall score (ADR-0032). */}
          {filtered.length >= floor && <ConfidenceBadge n={filtered.length} />}
          <span>{filtered.length} of {records.length} responses · overall <span className="font-medium text-foreground">{filtered.length >= floor ? overall(avg) ?? "–" : "–"}</span></span>
        </div>
      </div>

      {filtered.length < floor || filtered.length === 0 ? (
        <EmptyState title={filtered.length === 0 ? "No responses match these filters" : `This view needs at least ${floor} people`} description={filtered.length === 0 ? "Widen the filters." : "Widen the filters or add more profiles. The smallest group shown is set in Settings, under Your Circle."} />
      ) : (
        <>
          {/* The score table gets the full width up to very wide screens, so every column shows without sideways scrolling. */}
          <div className="grid gap-6 2xl:grid-cols-[minmax(0,1fr)_22rem]">
            <section aria-labelledby="heat-h" className="min-w-0 rounded-lg border bg-card p-4">
              <h2 id="heat-h" className="mb-3 font-semibold">Score by team</h2>
              {/* Fixed columns that share the width: the whole table fits on a laptop screen. Phones still scroll. */}
              <div className="overflow-x-auto" data-testid="score-table">
                <Table className="min-w-[44rem] table-fixed">
                  <TableCaption className="sr-only">Average score per team and perspective, 0 to 100</TableCaption>
                  <TableHeader>
                    <TableRow>
                      <TableHead scope="col" className="w-40 lg:w-48">Team</TableHead>
                      {shownPillars.map((p) => <TableHead scope="col" key={p.id} className="px-1 text-center text-xs whitespace-normal">{p.short}</TableHead>)}
                      <TableHead scope="col" className="px-1 text-center text-xs font-semibold whitespace-normal">Overall</TableHead>
                      {useMetrics && <TableHead scope="col" className="px-1 text-center text-xs whitespace-normal">Active in metrics</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visibleRows.map((t) => (
                      <TableRow key={t.team}>
                        <TableHead scope="row" className="font-normal whitespace-normal">
                          <button type="button" className="text-left font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring" onClick={() => { setDept(t.dept); setTeam(t.team); }}>
                            {t.team}
                          </button>
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">{t.dept} · {t.n} {t.n === 1 ? "person" : "people"}<ConfidenceBadge n={t.n} compact /></div>
                        </TableHead>
                        {shownPillars.map((p) => {
                          const v = t.s[p.id];
                          return (
                            <TableCell key={p.id} className="p-1 text-center">
                              {v === undefined ? "–" : (
                                <div className={cn("rounded-md px-1 py-2 text-sm font-semibold tabular-nums", LEVEL_TONE[levelOf(v)].cell)} title={levelOf(v)}>
                                  {v}<span className="sr-only"> {levelOf(v)}</span>
                                </div>
                              )}
                            </TableCell>
                          );
                        })}
                        <TableCell className="p-1 text-center"><OverallCell score={overall(t.s)} /></TableCell>
                        {useMetrics && <TableCell className="px-1 text-center tabular-nums">{t.active} / {t.n}</TableCell>}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <ul className="flex flex-wrap gap-3 text-xs" aria-label="Score levels">
                  {(["Needs support", "Developing", "Good", "Great"] as const).map((l, i) => (
                    <li key={l} className="flex items-center gap-1.5"><span className={cn("size-2.5 rounded-sm", LEVEL_TONE[l].dot)} aria-hidden="true" />{l} ({["0–39", "40–59", "60–79", "80–100"][i]})</li>
                  ))}
                </ul>
                {hiddenTeams > 0 && <p className="text-xs text-muted-foreground">Hidden: {hiddenTeams} team{hiddenTeams > 1 ? "s" : ""} where fewer than {floor} people shared</p>}
              </div>
              <HowCalculated>
                <ul className="space-y-1.5">
                  <li>{DEF.answerScore}</li>
                  <li>{DEF.pillarScore} {DEF.teamScore} {DEF.rounding}</li>
                  <li>{DEF.level}</li>
                  <li>{DEF.selfReported}</li>
                  <li>{floor === 1 ? "Every team is shown, even if 1 person shared." : `Teams where fewer than ${floor} people shared are hidden.`} {deptView ? "The profiles are from several teams, so that setting applies." : "The profiles are from one team."}{teamLevel && role !== ALL ? " A role filter at team level needs at least 2 people." : ""} Change it in Settings, under Your Circle.</li>
                  <li>{DEF.lowConfidence}</li>
                </ul>
              </HowCalculated>
            </section>

            <section aria-labelledby="invest-h" className="rounded-lg border bg-card p-4">
              <h2 id="invest-h" className="mb-3 flex items-center gap-2 font-semibold"><Lightbulb className="size-4 text-primary" aria-hidden="true" />Where to invest</h2>
              <ol className="space-y-4">
                {priorities.map(({ p, score, below }, i) => (
                  <li key={p.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">{i + 1}. {p.label}</span>
                      <LevelBadge score={score} />
                    </div>
                    <p className="text-xs text-muted-foreground">{below} of {filtered.length} below 60</p>
                    <p className="text-sm">{PILLAR_TIPS[p.id].low[viewAs]}</p>
                  </li>
                ))}
              </ol>
              {needCounts.length > 0 && (
                <div className="mt-5 border-t pt-4">
                  <h3 className="mb-2 text-sm font-medium">Most requested support</h3>
                  <ul className="space-y-1.5">
                    {needCounts.slice(0, 5).map((n) => (
                      <li key={n.label} className="grid grid-cols-[1fr_auto] items-center gap-x-2 text-sm">
                        <span>{n.label}</span><span className="tabular-nums">{n.n}</span>
                        <div className="col-span-2 h-1.5 rounded bg-muted"><div className="h-1.5 rounded bg-primary" style={{ width: `${(n.n / filtered.length) * 100}%` }} /></div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <HowCalculated>
                <ul className="space-y-1.5">
                  <li>{DEF.priorities}</li>
                  <li>{DEF.below60}</li>
                  <li>{DEF.needs}</li>
                </ul>
              </HowCalculated>
            </section>
          </div>

          <section aria-labelledby="ctx-h" className="rounded-lg border bg-card p-4">
            <h2 id="ctx-h" className="mb-3 font-semibold">Work context last month</h2>
            {ctxKnown.length === 0 ? <p className="text-sm text-muted-foreground">Not answered in this selection.</p> : (
              <div className="grid gap-4 md:grid-cols-2">
                {ctxQs.map((q) => (
                  <div key={q.id}>
                    <p className="mb-2 text-sm">{q.prompt}</p>
                    <ul className="space-y-1.5">
                      {q.options!.map((o) => {
                        const n = filtered.filter((r) => r.answers[q.id] === o.value).length;
                        return (
                          <li key={o.value} className="grid grid-cols-[minmax(0,14rem)_1fr_2rem] items-center gap-2 text-sm">
                            <span className="truncate" title={o.label}>{o.label}</span>
                            <div className="h-2.5 rounded bg-muted"><div className="h-2.5 rounded bg-primary" style={{ width: `${(n / ctxKnown.length) * 100}%` }} /></div>
                            <span className="text-right tabular-nums">{n}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            )}
            <p className="mt-3 text-sm"><span className="font-medium tabular-nums">{ctxLow} of {ctxKnown.length}</span> had a light or atypical month. Lower usage from them is expected and is not a gap to fix.</p>
          </section>

          <div className="grid gap-6 lg:grid-cols-3">
            {shownPillars.length >= 3 && (
              <section className="rounded-lg border bg-card p-4">
                <PillarRadar title="Perspective profile" pillars={pillars} series={[{ key: "team", scores: avg }, { key: "org", scores: orgAvg }]} />
                <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm" aria-label="Selection average / all respondents">
                  {shownPillars.map((p) => <li key={p.id} className="flex justify-between"><span>{p.label}</span><span className="tabular-nums">{avg[p.id] ?? "–"} / {orgAvg[p.id] ?? "–"}</span></li>)}
                </ul>
                <HowCalculated>
                  <p>{DEF.selectionVsAll}</p>
                </HowCalculated>
              </section>
            )}
            {settings.enabled.fluency && (
              <section aria-labelledby="flu-h" className="rounded-lg border bg-card p-4">
                <h2 id="flu-h" className="mb-3 font-semibold">AI fluency stages</h2>
                <ul className="space-y-3">
                  {fluencyQs.map((q) => {
                    const counts = stages.map((s) => filtered.filter((r) => r.answers[q.id] === s).length);
                    const total = counts.reduce((a, b) => a + b, 0) || 1;
                    return (
                      <li key={q.id}>
                        <div className="mb-1 flex justify-between text-sm"><span>{q.prompt}</span><span className="sr-only">{stages.map((s, i) => `${s} ${counts[i]}`).join(", ")}</span></div>
                        <div className="flex h-3 overflow-hidden rounded" aria-hidden="true">
                          {counts.map((c, i) => c > 0 && <div key={i} className={stageTone[i]} style={{ width: `${(c / total) * 100}%` }} />)}
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <ul className="mt-3 flex flex-wrap gap-3 text-xs">
                  {["Skeptic", "Explorer", "Collaborator", "Strategist"].map((s, i) => <li key={s} className="flex items-center gap-1.5"><span className={cn("size-2.5 rounded-sm", stageTone[i])} aria-hidden="true" />{s}</li>)}
                </ul>
                <HowCalculated>
                  <p>{DEF.stageCounts} The bar shows where pairing and coaching help most.</p>
                </HowCalculated>
              </section>
            )}
            {settings.enabled.fluency && <TeamFluencyPanel records={filtered} floor={floor} />}
            {settings.enabled.delivery && (
              <section aria-labelledby="time-h" className="rounded-lg border bg-card p-4">
                <h2 id="time-h" className="mb-3 font-semibold">Time saved per week</h2>
                <ul className="space-y-2">
                  {timeQ.options!.map((o) => {
                    const n = filtered.filter((r) => r.answers.d1 === o.value).length;
                    return (
                      <li key={o.value} className="grid grid-cols-[7rem_1fr_2rem] items-center gap-2 text-sm">
                        <span>{o.label}</span>
                        <div className="h-3 rounded bg-muted"><div className="h-3 rounded bg-primary" style={{ width: `${(n / filtered.length) * 100}%` }} /></div>
                        <span className="text-right tabular-nums">{n}</span>
                      </li>
                    );
                  })}
                </ul>
                <HowCalculated>
                  <p>{DEF.timeSavedCounts}</p>
                </HowCalculated>
              </section>
            )}
          </div>

          <section aria-labelledby="voice-h" className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="voice-h" className="font-semibold">Voices</h2>
              {hiddenVoices > 0 && <p className="text-xs text-muted-foreground">{teamLevel && role !== ALL ? `Comments from ${hiddenVoices} people hidden: too few people with this role in their team` : `Hidden: comments from ${hiddenVoices} people in teams where fewer than ${floor} people shared`}</p>}
            </div>
            {voices.length === 0 ? <p className="text-sm text-muted-foreground">No comments in this selection.</p> : (
              <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {voices.map((v, i) => (
                  <li key={i} className="rounded-lg border bg-card p-3">
                    <Badge variant="outline" className={cn("mb-2 border-transparent", v.kind === "Win" ? LEVEL_TONE.Great.cell : LEVEL_TONE.Developing.cell)}>{v.kind}</Badge>
                    <blockquote className="text-sm">“{v.text}”</blockquote>
                    <p className="mt-1 text-xs text-muted-foreground">{v.who}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="people-h" className="space-y-2">
            <h2 id="people-h" className="font-semibold">Respondents <span className="font-normal text-muted-foreground tabular-nums">({scored.length})</span></h2>
            {settings.visibility === "team" ? (
              <p className="max-w-prose text-sm text-muted-foreground">This Circle is set to team level, so names and single profiles are not shown. To change it, go to Settings, and tell your Circle first.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {[...scored].sort((a, b) => (a.r.name || "").localeCompare(b.r.name || "")).map(({ r }) => (
                  <Button key={r.id} variant="outline" size="sm" onClick={() => onOpenProfile(r.id)}>
                    {r.name || r.handle || "Anonymous"} · {r.role}
                  </Button>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

/** The overall score as a cell like the others, outlined so it stands out; the level is in the legend and read out. */
function OverallCell({ score }: { score: number | null | undefined }) {
  if (score === null || score === undefined) return <span className="text-sm text-muted-foreground">–</span>;
  const level = levelOf(score);
  return (
    <div className={cn("rounded-md px-1 py-2 text-sm font-bold tabular-nums ring-2 ring-foreground/40 ring-inset", LEVEL_TONE[level].cell)} title={level}>
      {score}<span className="sr-only"> {level}</span>
    </div>
  );
}
