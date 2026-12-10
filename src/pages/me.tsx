import { useEffect, useRef, useState } from "react";
import { ClipboardList, PlayCircle, UserRound } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ROLES, QUESTION_BANK_VERSION, type Response } from "@/data/assessment";
import { boardById } from "@/data/boards";
import { DEMO_PROFILE_ID, addDemo, nothingLoaded, removeDemo } from "@/data/demo";
import { checksFromRows, selfCheckRows } from "@/data/adapters/profiles";
import { QUICK_ITEMS, SHARPEN_ITEMS, SUGGESTED_GAP_DAYS, changeSince, daysBetween, mergeChecks, resultOf, withAnswers } from "@/data/self-check";
import { BoardHeader, BoardLinks } from "@/features/board-frame";
import { ownChecks, ownFluency, ownGoal, ownProfiles, useHub } from "@/features/hub-context";
import { DemoBanner } from "@/features/landing";
import { ChangeCard, CheckQuestions, FluencyCard, GoalCard, LearningCard, MakeProfileForm, PhaseCard, ResultCard, TipsCard, nextResultLine, readableDay, type PhaseState } from "@/features/me-board";
import { DEMO_ME_ACTIVITY, myDays, myKeys, myPhases } from "@/data/my-phase";
import { ProfileFileDialog } from "@/features/profile-file";
import { OpenOwnProfile } from "@/features/profile-view";
import { readSavedHandle, saveHandle } from "@/lib/device";
import { countPage, track } from "@/lib/stats";
import { cn } from "@/lib/utils";
import { MAX_FILE_MB, MAX_USAGE_MB, tooBig } from "@/data/usage";
import { readUsageFile } from "@/data/read-usage";
import { liveUsage, withUsageFile, withoutUsageFile } from "@/data/with-usage";
import { describeAdded, fileEntry } from "@/data/file-history";
import { readTextFile, sameExport } from "@/data/fluency";
import { MAX_MACHINES, describeSkipped, skippedCount } from "@/data/schemas";
import { extractFluency } from "@/data/files";

type Mode = "idle" | "quick" | "sharpen";

/** Today on the person's own calendar, YYYY-MM-DD (not UTC, so a result after midnight east of UTC gets the right day). */
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/**
 * "Where am I with AI?" (`/me`, step B1, ADR-0037): six quick questions give a first result on two axes, "Sharpen
 * this result" asks the other eight, with the change since the result before and one or two tips. Private to the
 * person: the answers live in this tab and in their own profile file, never in a team pack (spec section 7).
 */
export function MePage() {
  const b = boardById("me");
  const { state, commit, ownIds, setOwnIds, myChecks, setMyChecks, myGoal, setMyGoal, myFluency, setMyFluency, myUsage, setMyUsage } = useHub();
  const [savedHandle, setSavedHandle] = useState(readSavedHandle);
  const [mode, setMode] = useState<Mode>("idle");
  const resultHeading = useRef(false);
  useEffect(() => { countPage("me"); }, []);

  const sample = ownIds.has(DEMO_PROFILE_ID) ? state.records.find((r) => r.id === DEMO_PROFILE_ID) : undefined;
  const demo = !!sample;
  const own = ownProfiles(state.records, ownIds).at(-1);
  // Boards read canonical rows (ADR-0042): the person's own results become survey rows, then one result per day.
  // In the demo only the invented developer's results show, never mixed with yours (PR #52 review).
  const checks = checksFromRows(selfCheckRows(sample ? sample.checks ?? [] : ownChecks(state.records, ownIds, myChecks)));
  const latest = checks.length ? resultOf(checks[checks.length - 1]) : undefined;

  // Your phase per tool, from the usage days with your handle or work email (ADR-0042, ADR-0043). In the demo, only
  // the invented developer's days, which never reach team views.
  const suffix = state.settings.handleSuffix;
  const activity = sample ? DEMO_ME_ACTIVITY : state.activity;
  // With usage for several people loaded (a team's export), only the IDs in your own profile count: a typed handle
  // would let anyone look up one person's phase and credits here (PR #54 review). A file with only your rows (your
  // slice from Split metrics) can use the handle typed or saved on this device.
  const teamFile = !sample && new Set(activity.map((d) => d.person_key)).size > 1;
  const keys = sample ? new Set(["lvesela"]) : myKeys([...ownProfiles(state.records, ownIds), ...(teamFile ? [] : [{ handle: savedHandle }])], suffix);
  const phases = myPhases(myDays(activity, keys, suffix));
  const phaseState: PhaseState = phases ? "phases" : !keys.size ? (teamFile ? "need-profile" : "no-id") : !activity.length ? "no-usage" : "no-rows";
  const goal = sample ? sample.phaseGoal : ownGoal(state.records, ownIds, myGoal);
  // AI Fluency (ADR-0005), when the Circle has it on: your own profiles' files and those loaded here. The demo shows only its own.
  const fluencyOn = state.settings.enabled.fluency;
  const fluencyFromProfile = sample ? sample.fluency ?? [] : ownFluency(state.records, ownIds, []);
  const change = changeSince(checks);
  // At most one result a month (spec section 7): within a month of the latest, you can sharpen it or redo it on its
  // own day, but not start a new one.
  const gap = latest ? daysBetween(latest.date, today()) : Infinity;
  // A latest result dated after today (a wrong clock, a hand-edited file) never blocks answering.
  const canAgain = !latest || latest.date === today() || gap < 0 || gap >= SUGGESTED_GAP_DAYS;
  const canSharpen = !!latest?.provisional && gap >= 0 && gap < SUGGESTED_GAP_DAYS;

  // After answering, focus moves to the result, so a keyboard or screen reader user hears it.
  useEffect(() => {
    if (!resultHeading.current || mode !== "idle") return;
    resultHeading.current = false;
    document.getElementById("me-result-h")?.focus();
  }, [mode, latest?.date, latest?.answered]);

  const tryDemo = () => {
    commit(addDemo);
    setOwnIds((cur) => new Set(cur).add(DEMO_PROFILE_ID));
    track("demo-opened");
  };
  const leaveDemo = () => {
    commit(removeDemo);
    setOwnIds((cur) => new Set([...cur].filter((id) => id !== DEMO_PROFILE_ID)));
  };
  const answered = (answers: Record<string, number>) => {
    // "Answer the other 8 questions" (Sharpen) adds to the latest result; a new result on the same day replaces that day's.
    // Only the day answered is kept in the tab: earlier results stay in the profile they came from.
    const day = mode === "sharpen" && latest
      ? withAnswers(checks, latest.date, answers).find((c) => c.date === latest.date)!
      : { date: today(), answers };
    setMyChecks(mergeChecks(myChecks, [day]));
    track(mode === "sharpen" ? "result-sharpened" : "quick-pass-answered");
    resultHeading.current = true;
    setMode("idle");
  };
  const openOwn = (r: Response) => {
    commit((cur) => ({ ...cur, records: [...cur.records.filter((x) => x.id !== r.id), r] }));
    setOwnIds((cur) => new Set(cur).add(r.id));
  };
  const makeProfile = (p: { team: string; name: string; handle: string }) => {
    const r: Response = {
      id: `r-${Date.now().toString(36)}`, submittedAt: new Date().toISOString(), name: p.name, ...(p.handle ? { handle: p.handle } : {}),
      role: ROLES[0], department: "Unassigned", team: p.team, seniority: "", environment: "", answers: {}, bank: QUESTION_BANK_VERSION,
      checks: mergeChecks(checks), ...(goal ? { phaseGoal: goal } : {}), ...(fluencyOn && myFluency.length ? { fluency: [...myFluency] } : {}),
    };
    if (p.handle) { saveHandle(p.handle); setSavedHandle(readSavedHandle()); }
    openOwn(r);
    toast.success("Your profile is ready. Download it to keep your result.");
  };
  // Your usage export, read here: the same reader and baselines as Files and data (ADR-0042). With a team's file,
  // only the IDs in your own profile count (decision 175).
  const loadUsage = async (file: File) => {
    if (tooBig(file, MAX_USAGE_MB)) { toast.error(`${file.name} is larger than ${MAX_USAGE_MB} MB. Ask your lead for a file with only your rows (Split metrics).`); return; }
    try {
      const res = await readUsageFile(file);
      if (!res.rows) { toast.error(`${file.name} has no user rows. Pick a GitHub Copilot usage export (NDJSON).`); return; }
      const metrics = res.metrics.map((m) => ({ ...m, file: file.name }));
      commit((cur) => withUsageFile(cur, metrics, res.activity, fileEntry(file, "loaded", describeAdded({ users: res.metrics.length }))).next);
      // Kept so this file alone can be removed later; the same name again replaces it.
      setMyUsage((cur) => [...cur.filter((f) => f.name !== file.name), { name: file.name, metrics, activity: res.activity }]);
      track("usage-export-loaded");
      toast.success(`Loaded usage from ${file.name}.`);
      // Lines left out are named, as in Files and data (PR #55 review).
      if (skippedCount(res.skipped)) toast.warning(`${file.name}: ${describeSkipped(res.skipped, "line")}`);
    } catch {
      toast.error(`${file.name} could not be read. Pick a GitHub Copilot usage export (NDJSON).`);
    }
  };
  // Your AI Fluency file, one per machine: kept in this tab, and in your profile file when you make or download it.
  const loadFluency = async (file: File) => {
    if (tooBig(file)) { toast.error(`${file.name} is larger than ${MAX_FILE_MB} MB. An AI Fluency file is much smaller: check that you picked the right file.`); return; }
    try {
      const f = extractFluency(JSON.parse(await readTextFile(file)), file.name);
      if (!f.categories?.length && !f.values?.length) { toast.error(`No AI Fluency stages in ${file.name}. Open a profile file with "Open your profile file"; make a Fluency file with the command shown.`); return; }
      const have = ownFluency(state.records, ownIds, myFluency);
      if (have.some((x) => sameExport(x, f))) { toast.error(`${file.name} is already loaded. Load the file from another machine instead.`); return; }
      if (have.length >= MAX_MACHINES) { toast.error(`Up to ${MAX_MACHINES} files, one per machine.`); return; }
      // The newest list, so two files picked quickly both stay (PR #55 review).
      setMyFluency((cur) => (cur.some((x) => sameExport(x, f)) ? cur : [...cur, f]));
      track("fluency-attached");
      toast.success(`Read ${f.categories?.length ?? 0} categories from ${file.name}.`);
    } catch {
      toast.error(`${file.name} could not be read as JSON.`);
    }
  };
  // Files loaded here that are still on the page (Files and data can remove all usage).
  const shownUsage = liveUsage(myUsage, state.activity);
  const phaseProps = {
    phases, state: phaseState, demo, canType: !teamFile && !sample,
    onHandle: (h: string) => { saveHandle(h); setSavedHandle(h); }, onLoad: (f: File) => void loadUsage(f),
    usageFiles: shownUsage.map((f) => f.name),
    onRemove: (name: string) => {
      const removed = shownUsage.find((f) => f.name === name);
      if (!removed) return;
      // Only files still on the page can bring a day back (PR #57 review).
      const remaining = shownUsage.filter((f) => f !== removed);
      commit((cur) => withoutUsageFile(cur, removed, remaining));
      setMyUsage(() => remaining);
      toast.success(`${name} removed.`);
    },
    otherUsage: state.activity.length > 0 && !shownUsage.length,
  };
  const fluencyFiles = demo ? [] : myFluency;
  const fluencyLoaded = fluencyFromProfile.length + fluencyFiles.length > 0;
  const fluencyProps = {
    fromProfile: fluencyFromProfile, files: fluencyFiles, demo,
    onLoad: (f: File) => void loadFluency(f), onRemove: (i: number) => setMyFluency((cur) => cur.filter((_, k) => k !== i)),
  };
  const sharedId = (id: string) => !ownIds.has(id) && state.records.some((x) => x.id === id);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <BoardHeader b={b} />
      {demo && <DemoBanner onLeave={leaveDemo} />}

      {mode === "quick" && (
        <CheckQuestions items={QUICK_ITEMS} title="Six quick questions" submitLabel="See my result" onDone={answered} onCancel={() => setMode("idle")}
          intro="About the last two weeks. Pick the answer closest to how you work now; there are no right answers." />
      )}
      {mode === "sharpen" && (
        <CheckQuestions items={SHARPEN_ITEMS} title="The other 8 questions" submitLabel="Update my result" onDone={answered} onCancel={() => setMode("idle")}
          intro={`Eight more questions about the last two weeks. They are added to your result from ${latest ? readableDay(latest.date) : "today"}.`} />
      )}

      {mode === "idle" && !latest && (
        <section aria-labelledby="me-start-h" className="space-y-4 rounded-lg border bg-muted/40 p-5">
          <h2 id="me-start-h" className="text-lg font-semibold tracking-tight">Six quick questions</h2>
          <p className="text-sm">
            How you work with AI agents, and the engineering habits around it, in the last two weeks. About a minute.
            You get a first result on two axes and one or two things to try next.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            {/* Your own step first, then the demo (decision 142). */}
            <Button onClick={() => setMode("quick")}>Answer six questions</Button>
            {nothingLoaded(state) && <Button variant="secondary" onClick={tryDemo}><PlayCircle aria-hidden="true" />Try the demo</Button>}
          </div>
          <p className="text-sm text-muted-foreground">
            Your answers stay in this browser tab until you keep them in your profile file. The demo shows an invented developer's results.
          </p>
        </section>
      )}

      {latest && mode === "idle" && (
        <>
          <ResultCard r={latest} demo={demo} onSharpen={canSharpen ? () => setMode("sharpen") : undefined} onAgain={canAgain ? () => setMode("quick") : undefined}
            firstNote={change || demo ? undefined : `This is your first result. Keep it in your profile file below; next time, open the file here to see what changed. ${nextResultLine(latest.date, today())}`} />
          {/* The tips right under the result, so they are seen first (Mohamed, 9 Dec), with the learning habit beside them. */}
          <div className="grid gap-6 md:grid-cols-3">
            <div className="md:col-span-2"><TipsCard r={latest} /></div>
            <LearningCard />
          </div>
        </>
      )}
      {/* The answer first, then what sets it up (DESIGN.md, Layout): measured cards once they have data. */}
      {mode === "idle" && phases && <PhaseCard {...phaseProps} />}
      {/* Your goal and, with two results, the change: two across, so no long run of full-width cards (DESIGN.md). */}
      {mode === "idle" && (latest || phases || demo) && (
        <div className={cn("grid items-start gap-6", ((latest && change) || !latest) && "md:grid-cols-2")}>
          <GoalCard goal={goal} current={phases?.reach?.phase} demo={demo} today={today()}
            onSet={(phase) => { setMyGoal({ phase, set: today() }); track("phase-goal-set"); }} onClear={() => setMyGoal(null)} />
          {latest && change && <ChangeCard change={change} latestDay={latest.date} today={today()} demo={demo} />}
          {!latest && <LearningCard />}
        </div>
      )}
      {mode === "idle" && fluencyOn && fluencyLoaded && <FluencyCard {...fluencyProps} />}
      {/* Cards that still wait for a file sit together, two across, after the answer. */}
      {mode === "idle" && (!phases || (fluencyOn && !fluencyLoaded)) && (
        <section aria-labelledby="me-data-h" className="space-y-3">
          <div className="space-y-1">
            <h2 id="me-data-h" className="text-base font-semibold">Add your data</h2>
            <p className="text-sm text-muted-foreground">Measured data from your own files, shown beside your answers and never merged with them.</p>
          </div>
          <div className={cn("grid items-start gap-6", !phases && fluencyOn && !fluencyLoaded && "md:grid-cols-2")}>
            {!phases && <PhaseCard {...phaseProps} />}
            {fluencyOn && !fluencyLoaded && <FluencyCard {...fluencyProps} />}
          </div>
        </section>
      )}

      {!demo && (
        <section aria-labelledby="me-keep-h" className="space-y-3 rounded-lg border p-4 sm:p-5">
          <div className="space-y-1">
            <h2 id="me-keep-h" className="text-base font-semibold">{latest ? "Keep your result" : "Been here before?"}</h2>
            <p className="text-sm text-muted-foreground">
              {latest
                ? "This browser doesn't keep your answers. Your profile file keeps your results for next time. The app never shows them to your lead, and you choose whether to send the file to anyone."
                : "Open your profile file to see your last result and, after you answer again, what changed."}
            </p>
          </div>
          {latest && !own && <MakeProfileForm team={state.settings.circleTeam} handle={readSavedHandle()} askHandle={!teamFile} onMake={makeProfile} />}
          <div className="flex flex-wrap gap-3">
            {latest && own && (
              <ProfileFileDialog r={own} settings={state.settings} canEdit
                onUpdate={(r) => commit((cur) => ({ ...cur, records: cur.records.map((x) => (x.id === r.id ? r : x)) }))} />
            )}
            <OpenOwnProfile onOpen={openOwn} sharedId={sharedId} suffix={state.settings.handleSuffix} />
          </div>
          {/* Links until B5 joins today's views into this page (Mohamed, 9 Dec). */}
          <div className="space-y-2 border-t pt-3">
            <p className="text-sm text-muted-foreground">
              The full self-assessment (more questions about your work, time and value) and Profile & tips are on their own pages for now. The full self-assessment starts with your name, team and AI Fluency file from here.
            </p>
            <nav aria-label="More about you" className="flex flex-wrap gap-3">
              <Button variant="outline" asChild><Link to="/explore" state={{ tab: "fill" }}><ClipboardList aria-hidden="true" />Full self-assessment</Link></Button>
              <Button variant="outline" asChild><Link to="/explore" state={{ tab: "profile", ...(own ? { profile: own.id } : {}) }}><UserRound aria-hidden="true" />Profile & tips</Link></Button>
            </nav>
          </div>
        </section>
      )}

      <BoardLinks />
    </div>
  );
}
