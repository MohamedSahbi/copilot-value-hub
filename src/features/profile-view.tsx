import { toast } from "sonner";
import { DEF } from "@/data/definitions";
import { FolderOpen, HeartHandshake, Lightbulb, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/states";
import { cn } from "@/lib/utils";
import {
  PATH, lowContext, PILLARS, PILLAR_TIPS, QUESTIONS, WELLBEING_NOTE, audienceOf, averageScores, enabledPillars, overall, wellbeingNote, scoreResponse,
  type HubSettings, type Response,
} from "@/data/assessment";
import { MAX_FILE_MB, metricFor, parseHubJson, tooBig, type UserMetric } from "@/data/files";
import { handleKey } from "@/data/matching";
import { teamAverageMin } from "@/data/floors";
import { readSavedHandle as savedHandle } from "@/lib/device";
import { NoteCallout, ProfileFileDialog } from "@/features/profile-file";
import { HowCalculated, LevelBadge, PillarRadar } from "@/features/shared";
import { GrowthPlan } from "@/features/growth-plan";
import { FluencyDetail } from "@/features/fluency-view";
import { FileButton } from "@/features/shared";
import { track } from "@/lib/stats";
import { useConfirm } from "@/hooks/use-confirm";

/** `ownIds`: profiles filled in on this tab. At team level only those can be opened here (ADR-0010). */
/** `onOpenDemo`: while the demo is on, opens its sample profile in place of your own. */
export function Profile({ records, metrics, settings, ownIds, selectedId, onSelect, onUpdate, onOpenOwn, onOpenDemo }: {
  records: Response[]; metrics: UserMetric[]; settings: HubSettings; ownIds: ReadonlySet<string>; selectedId: string | null; onOpenDemo?: () => void;
  onSelect: (id: string) => void; onUpdate: (r: Response) => void; onOpenOwn: (r: Response) => void;
}) {
  const teamLevel = settings.visibility === "team";
  const openable = teamLevel ? records.filter((x) => ownIds.has(x.id)) : records;
  const r = openable.find((x) => x.id === selectedId) ?? openable[openable.length - 1];
  const sharedId = (id: string) => !ownIds.has(id) && records.some((x) => x.id === id);
  if (!r) return (
    <div className="space-y-3">
      {teamLevel
        ? <EmptyState icon={UserRound} title="No profile of yours yet" description="This Circle is set to team level, so this tab shows only your own profile. Fill in the assessment, or open the profile file you saved last time to get back to your tips." />
        : <EmptyState icon={UserRound} title="No profile yet" description="Fill in the assessment, or open the profile file you saved last time." />}
      <div className="flex flex-wrap justify-center gap-2"><OpenOwnProfile onOpen={onOpenOwn} sharedId={sharedId} suffix={settings.handleSuffix} />
        {onOpenDemo && <Button variant="secondary" onClick={onOpenDemo}>Open the sample profile</Button>}</div>
    </div>
  );
  const pillars = enabledPillars(settings);
  const shownPillars = PILLARS.filter((p) => pillars.includes(p.id));
  const score = (x: Response) => scoreResponse(x, pillars, settings.mindsetQuestions);
  const s = score(r);
  const teamMembers = records.filter((x) => x.team === r.team);
  // A team average needs someone to compare with, and follows "Hide teams with fewer than N people",
  // including a higher number people agreed to (ADR-0044, decision 130).
  const teamMin = teamAverageMin(settings, records);
  const teamAvg = teamMembers.length >= teamMin ? averageScores(teamMembers.map(score)) : {};
  const orgAvg = averageScores(records.map(score));
  const prev = r.handle ? records.filter((x) => x.handle?.toLowerCase() === r.handle!.toLowerCase() && x.id !== r.id && x.submittedAt < r.submittedAt).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0] : undefined;
  const prevS = prev ? score(prev) : undefined;
  const m = settings.enabled.metrics ? metricFor(metrics, r.handle) : undefined;
  const aud = audienceOf(r.role);
  const ranked = PILLARS.filter((p) => s[p.id] !== undefined).sort((a, b) => s[a.id]! - s[b.id]!);
  const focus = ranked.filter((p) => s[p.id]! < 60).slice(0, 3);
  const strengths = [...ranked].reverse().filter((p) => s[p.id]! >= 80).slice(0, 2);
  const used = (r.answers.a1 as string[] | undefined) ?? [];
  const fluencyQs = QUESTIONS.filter((q) => q.section === "AI fluency" && q.pillar);
  const note = wellbeingNote(r.answers, settings.enabled);
  const stageIdx = (v: unknown) => ["skeptic", "explorer", "collaborator", "strategist"].indexOf(String(v));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">{r.name || "Anonymous"}</h2>
          <p className="text-sm text-muted-foreground">{r.handle && `@${r.handle} · `}{r.email && `${r.email} · `}{r.role} · {r.team} · {r.department}{r.seniority && ` · ${r.seniority}`} · {new Date(r.submittedAt).toLocaleDateString()}</p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <LevelBadge score={overall(s)} />
          <OpenOwnProfile onOpen={onOpenOwn} sharedId={sharedId} suffix={settings.handleSuffix} />
          <ProfileFileDialog key={r.id} r={r} settings={settings} canEdit={ownIds.has(r.id)} onUpdate={onUpdate} />
          {openable.length > 1 && (
            <div className="grid gap-1">
              <Label htmlFor="pick" className="text-xs text-muted-foreground">Respondent</Label>
              <Select value={r.id} onValueChange={onSelect}>
                <SelectTrigger id="pick" size="sm" className="min-w-56"><SelectValue /></SelectTrigger>
                <SelectContent>{openable.map((x) => <SelectItem key={x.id} value={x.id}>{x.name || "Anonymous"} · {x.team}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          )}
        </div>
      </div>

      {/* Only on your own profile (the demo's sample profile counts once opened as yours): a lead opening someone's profile never sees it. */}
      {ownIds.has(r.id) && note && (
        <aside aria-label="A note for you" data-testid="wellbeing-note" className="flex max-w-prose gap-3 rounded-lg border bg-muted p-4 text-sm">
          <HeartHandshake className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <p>{WELLBEING_NOTE[note]}</p>
        </aside>
      )}

      <GrowthPlan key={r.id} r={r} scores={s} pillars={pillars} canEdit={ownIds.has(r.id)} onMarks={(tipMarks) => onUpdate({ ...r, tipMarks: Object.keys(tipMarks).length ? tipMarks : undefined })} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <section className="space-y-6 rounded-lg border bg-card p-4">
          <div className="grid gap-6 md:grid-cols-2">
            <PillarRadar pillars={pillars} title="Your profile vs team and all respondents" series={[{ key: "person", scores: s }, { key: "team", scores: teamAvg }, { key: "org", scores: orgAvg }]} />
            <Table>
              <TableCaption className="sr-only">Your score per perspective</TableCaption>
              <TableHeader><TableRow><TableHead scope="col">Perspective</TableHead><TableHead scope="col">You</TableHead>{prevS && <TableHead scope="col" className="text-right">Since last time</TableHead>}<TableHead scope="col" className="text-right">Team</TableHead></TableRow></TableHeader>
              <TableBody>
                {shownPillars.map((p) => (
                  <TableRow key={p.id}><TableHead scope="row" className="font-normal">{p.label}</TableHead><TableCell><LevelBadge score={s[p.id]} /></TableCell>{prevS && <TableCell className="text-right tabular-nums">{s[p.id] !== undefined && prevS[p.id] !== undefined ? `${s[p.id]! - prevS[p.id]! > 0 ? "+" : ""}${s[p.id]! - prevS[p.id]!}` : "–"}</TableCell>}<TableCell className="text-right tabular-nums">{teamAvg[p.id] ?? "–"}</TableCell></TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <NoteCallout r={r} about="self-assessment" />
          <HowCalculated>
            <ul className="space-y-1.5">
              <li>{DEF.answerScore} {DEF.pillarScore}</li>
              <li>{DEF.rounding}</li>
              <li>{DEF.level}</li>
              <li>Team average appears only when your team has {teamMin} or more responses.</li>
              <li>{DEF.sinceLast}</li>
              <li>{DEF.fairest}</li>
            </ul>
          </HowCalculated>
          {m && (
            <div className="grid gap-4 md:grid-cols-2">
              {m && (
                <div>
                  <h3 className="mb-2 text-sm font-medium">Usage metrics</h3>
                  <div className="mb-2"><NoteCallout r={r} about="usage" /></div>
                  <dl className="grid grid-cols-2 gap-2 text-sm">
                    {([["Active days", `${m.activeDays} / ${m.days}`], ...(m.interactions !== undefined ? [["Interactions", m.interactions] as const] : []), ...(m.generations !== undefined ? [["Code generations", m.generations] as const] : []), ["Agent edits / chat", `${m.usedAgent ? "Yes" : "No"} / ${m.usedChat ? "Yes" : "No"}`],
                      ...(m.credits !== undefined ? [["AI credits", m.credits] as const] : []), ...(m.locAdded !== undefined ? [["Lines added", m.locAdded] as const] : [])] as const).map(([k, v]) => (
                      <div key={k} className="rounded-md border p-2"><dt className="text-xs text-muted-foreground">{k}</dt><dd className="font-semibold tabular-nums">{v}</dd></div>
                    ))}
                  </dl>
                  <HowCalculated>
                    <ul className="space-y-1.5"><li>{DEF.activeDays}</li>{m.credits !== undefined && <li>{DEF.credits}</li>}{m.locAdded !== undefined && <li>{DEF.linesAdded}</li>}</ul>
                  </HowCalculated>
                </div>
              )}
            </div>
          )}
          {settings.enabled.adoption && <div>
            <h3 className="mb-3 text-sm font-medium">Adoption path</h3>
            <ol className="flex flex-wrap items-center gap-2">
              {PATH.map((step, i) => {
                const on = step.features.some((f) => used.includes(f));
                return (
                  <li key={step.id} className="flex items-center gap-2">
                    <span className={cn("rounded-full border px-3 py-1 text-sm", on ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground")}>
                      {step.label}<span className="sr-only">{on ? " (in use)" : " (not yet)"}</span>
                    </span>
                    {i < PATH.length - 1 && <span aria-hidden="true" className="text-muted-foreground">→</span>}
                  </li>
                );
              })}
            </ol>
          </div>}
          {settings.enabled.fluency && <div>
            <h3 className="mb-3 text-sm font-medium">AI fluency stages</h3>
            <ul className="grid gap-2 sm:grid-cols-2">
              {fluencyQs.map((q) => {
                const idx = stageIdx(r.answers[q.id]);
                return (
                  <li key={q.id} className="flex items-center justify-between gap-2 text-sm">
                    <span>{q.prompt}</span>
                    <span className="flex items-center gap-1" aria-label={idx >= 0 ? q.options![idx].label : "Not answered"}>
                      {[0, 1, 2, 3].map((i) => <span key={i} className={cn("h-2 w-6 rounded-sm", i <= idx ? "bg-primary" : "bg-muted")} aria-hidden="true" />)}
                      <span className="ml-1 w-20 text-xs">{idx >= 0 ? q.options![idx].label : "–"}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>}
        </section>

        <section aria-labelledby="tips-h" className="space-y-4 rounded-lg border bg-card p-4">
          <h2 id="tips-h" className="flex items-center gap-2 font-semibold"><Lightbulb className="size-4 text-primary" aria-hidden="true" />Focus areas</h2>
          {lowContext(r) && (
            <p className="rounded-md border p-3 text-sm">You had a light or atypical month for hands-on work. Usage-related scores will be lower, and that is expected. Pick at most one tip for now.</p>
          )}
          {focus.length === 0 && <p className="text-sm">No gaps below 60. Keep sharing what works.</p>}
          {focus.length > 0 && (
            <ol className="space-y-3">
              {focus.map((p) => (
                <li key={p.id} className="space-y-1">
                  <div className="flex items-center justify-between gap-2"><span className="text-sm font-medium">{p.label}</span><LevelBadge score={s[p.id]} /></div>
                  <p className="text-sm">{PILLAR_TIPS[p.id].low[aud]}</p>
                </li>
              ))}
            </ol>
          )}
          {focus.length > 0 && <p className="text-xs text-muted-foreground">Ordered by your lowest perspectives under 60. Ideas to try, not targets.</p>}
          {strengths.length > 0 && (
            <div className="border-t pt-3">
              <h3 className="mb-2 text-sm font-medium">Strengths</h3>
              <ul className="space-y-1.5 text-sm">{strengths.map((p) => <li key={p.id}><span className="font-medium">{p.label}:</span> {PILLAR_TIPS[p.id].high}</li>)}</ul>
            </div>
          )}
        </section>
      </div>
      {settings.enabled.fluency && (r.fluency?.length ?? 0) > 0 && <NoteCallout r={r} about="fluency" />}
      {settings.enabled.fluency && <FluencyDetail r={r} />}
    </div>
  );
}

/**
 * Checks that a profile file is the person's own before it opens on their page (ADR-0010). With a saved handle the
 * handles must match (your own profile in a loaded team pack still opens). Without one, a profile someone shared
 * with this page is refused, and any other asks "Is this you?". Returns true when it may open; says why when not.
 */
export function useOwnProfileCheck(sharedId: (id: string) => boolean, suffix: string) {
  const confirm = useConfirm();
  return async (p: Response): Promise<boolean> => {
    const mine = savedHandle();
    if (mine && p.handle) {
      if (handleKey(p.handle, suffix) !== handleKey(mine, suffix)) { toast.error(`This profile belongs to ${p.handle}, not to you (${mine}). Open your own profile file here.`); return false; }
      return true;
    }
    if (sharedId(p.id)) { toast.error("This profile was shared with you by someone else. Only its owner can open it here."); return false; }
    // No handle to compare (none saved here, or none in the file): ask before opening someone's answers (PR #19 re-review).
    const who = [p.name?.trim() || "No name", p.handle?.trim() && `@${p.handle.trim()}`, [p.role, p.team && `in ${p.team}`].filter(Boolean).join(" ")].filter(Boolean).join(", ");
    return confirm({
      title: "Is this you?",
      description: `This profile file belongs to: ${who}. Open it only if it is your own. Someone else's profile file stays theirs: send it back or load it in Files & data if they shared it with your Circle.`,
      confirmLabel: "Yes, it's mine", cancelLabel: "No, don't open it",
    });
  };
}

/** Opens the developer's own saved profile file, to get back to their tips (ADR-0022). */
/** `sharedId`: true for a profile someone else shared with this page, which only its owner may open here (ADR-0010). */
export function OpenOwnProfile({ onOpen, sharedId, suffix, size }: { onOpen: (r: Response) => void; sharedId: (id: string) => boolean; suffix: string; size?: "default" | "sm" }) {
  const isOwn = useOwnProfileCheck(sharedId, suffix);
  const open = async (file: File) => {
    if (tooBig(file)) { toast.error(`This file is larger than ${MAX_FILE_MB} MB. A profile file is much smaller: check that you picked the right one.`); return; }
    try {
      const res = parseHubJson(JSON.parse(await file.text()), `own-${Date.now().toString(36)}`);
      if (res.error) { toast.error(res.error); return; }
      if (res.settings || res.profiles.length !== 1) { toast.error("Open your own profile file here. Team packs and other files go in Files & data."); return; }
      const p = res.profiles[0];
      if (!(await isOwn(p))) return;
      onOpen(p);
      toast.success("Your profile is open. Download it again after you tick tips, to keep them.");
      track("profile-file-opened");
    } catch {
      toast.error("This file could not be read.");
    }
  };
  return <FileButton label="Open your profile file" accept=".json,application/json" variant="outline" size={size} icon={FolderOpen} onFiles={(f) => void open(f[0])} />;
}
