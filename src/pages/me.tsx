import { useEffect, useRef, useState } from "react";
import { PlayCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ROLES, QUESTION_BANK_VERSION, type Response } from "@/data/assessment";
import { boardById } from "@/data/boards";
import { audienceText } from "@/data/circle";
import { DEMO_ME_FLUENCY, DEMO_ME_MORE, DEMO_PROFILE_ID, addDemo, nothingLoaded, removeDemo } from "@/data/demo";
import { moreAnswers, withMoreAnswers } from "@/data/more-questions";
import { MoreQuestionsCard } from "@/features/more-questions-card";
import { checksFromRows, selfCheckRows } from "@/data/adapters/profiles";
import { QUICK_ITEMS, SHARPEN_ITEMS, SUGGESTED_GAP_DAYS, changeSince, daysBetween, mergeChecks, resultOf, withAnswers } from "@/data/self-check";
import { BoardHeader, BoardLinks } from "@/features/board-frame";
import { ownChecks, ownFluency, ownGoal, ownProfiles, useHub } from "@/features/hub-context";
import { DemoBanner } from "@/features/landing";
import { ChangeCard, CheckQuestions, FluencyCard, GoalCard, LearningCard, MakeProfileForm, PhaseCard, ResultCard, nextResultLine, readableDay, type PhaseState } from "@/features/me-board";
import { DEMO_ME_ACTIVITY, myDays, myKeys, myPhases } from "@/data/my-phase";
import { ProfileFileDialog } from "@/features/profile-file";
import { TipsCard } from "@/features/tips-card";
import type { TipData } from "@/data/tips";
import { YourFilesCard } from "@/features/my-files-card";
import { OpenOwnProfile, useOwnProfileCheck } from "@/features/own-profile";
import { readSavedHandle, saveHandle } from "@/lib/device";
import { countPage, track } from "@/lib/stats";
import { cn } from "@/lib/utils";
import { MAX_FILE_MB, MAX_USAGE_MB, tooBig } from "@/data/usage";
import { readUsageFile } from "@/data/read-usage";
import { liveUsage, withUsageFile, withoutUsageFile } from "@/data/with-usage";
import { describeAdded, fileEntry } from "@/data/file-history";
import { mergeFluency, readTextFile, sameExport } from "@/data/fluency";
import { MAX_MACHINES, describeSkipped, skippedCount } from "@/data/schemas";
import { extractFluency, parseHubJson } from "@/data/files";
import { handleKey } from "@/data/matching";
import { countOf, sortMyFiles } from "@/data/my-files";
import type { FluencySummary } from "@/data/assessment";

type Mode = "idle" | "quick" | "sharpen";

/** A new profile's id, from the time it is made. */
const newProfileId = () => `r-${Date.now().toString(36)}`;

/** "a, b and c". */
const listOf = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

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
  const { state, commit, ownIds, setOwnIds, myChecks, setMyChecks, myGoal, setMyGoal, myFluency, setMyFluency, myUsage, setMyUsage, myMore, setMyMore } = useHub();
  const [savedHandle, setSavedHandle] = useState(readSavedHandle);
  const [mode, setMode] = useState<Mode>("idle");
  // "More questions" open: its form shows on its own, like the six questions, so one green button shows at a time.
  const [moreOpen, setMoreOpen] = useState(false);
  const idle = mode === "idle" && !moreOpen;
  const resultHeading = useRef(false);
  const sharedId = (id: string) => !ownIds.has(id) && state.records.some((x) => x.id === id);
  const isOwnProfile = useOwnProfileCheck(sharedId, state.settings.handleSuffix);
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
  const keys = sample ? new Set(["dev-lucie-sample"]) : myKeys([...ownProfiles(state.records, ownIds), ...(teamFile ? [] : [{ handle: savedHandle }])], suffix);
  const mine = myDays(activity, keys, suffix);
  const phases = myPhases(mine);
  // No usage first: "Your files" asks for it, so the phase card waits for a handle only once there is usage to read.
  const phaseState: PhaseState = phases ? "phases" : !activity.length ? "no-usage" : !keys.size ? (teamFile ? "need-profile" : "no-id") : "no-rows";
  const goal = sample ? sample.phaseGoal : ownGoal(state.records, ownIds, myGoal);
  // AI Fluency (ADR-0005), when the Circle has it on: your own profiles' files and those loaded here. The demo shows only its own.
  const fluencyOn = state.settings.enabled.fluency;
  // The demo shows an invented AI Fluency file, so its card is full rather than one line (Q2, F9).
  const fluencyFromProfile = sample ? (sample.fluency?.length ? sample.fluency : [...DEMO_ME_FLUENCY]) : ownFluency(state.records, ownIds, []);
  // "More questions" (B5a): your profile's answers, with any given in this tab before you made a profile. The demo's are invented.
  // With a profile open, its answers count (saving writes them there); the tab's are only for before you make one (PR #75 review).
  const more = sample ? { ...DEMO_ME_MORE, ...moreAnswers(sample.answers) } : own ? moreAnswers(own.answers) : myMore;
  const saveMore = (answers: Record<string, string | string[]>) => {
    setMyMore(answers);
    if (own) commit((cur) => ({ ...cur, records: cur.records.map((x) => (x.id === own.id ? { ...x, answers: withMoreAnswers(x.answers, answers), bank: QUESTION_BANK_VERSION } : x)) }));
    track("more-questions-answered");
    toast.success(own ? "Saved in your profile. Download your profile file to keep it." : "Saved in this tab. Make your profile file below to keep it.");
  };
  const change = changeSince(checks);
  // At most one result a month (spec section 7): within a month of the latest, you can sharpen it or redo it on its
  // own day, but not start a new one.
  const gap = latest ? daysBetween(latest.date, today()) : Infinity;
  // A latest result dated after today (a wrong clock, a hand-edited file) never blocks answering.
  const canAgain = !latest || latest.date === today() || gap < 0 || gap >= SUGGESTED_GAP_DAYS;
  const canSharpen = !!latest?.provisional && gap >= 0 && gap < SUGGESTED_GAP_DAYS;

  // The form shows on its own: bring it into view, as the six questions open at the top.
  useEffect(() => { if (moreOpen) document.getElementById("me-more")?.scrollIntoView({ block: "start" }); }, [moreOpen]);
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
      id: newProfileId(), submittedAt: new Date().toISOString(), name: p.name, ...(p.handle ? { handle: p.handle } : {}),
      role: ROLES[0], department: "Unassigned", team: p.team, seniority: "", environment: "", answers: moreAnswers(myMore), bank: QUESTION_BANK_VERSION,
      checks: mergeChecks(checks), ...(goal ? { phaseGoal: goal } : {}), ...(fluencyOn && myFluency.length ? { fluency: [...myFluency] } : {}),
    };
    if (p.handle) { saveHandle(p.handle); setSavedHandle(readSavedHandle()); }
    openOwn(r);
    toast.success("Your profile is ready. Download it to keep your result.");
  };
  // Your usage export, read here: the same reader and baselines as Files and data (ADR-0042). With a team's file,
  // only the IDs in your own profile count (decision 175).
  // `quiet`: "Load my files" says what it loaded in one message instead of one per file. Returns true when loaded.
  const loadUsage = async (file: File, quiet = false): Promise<boolean> => {
    if (tooBig(file, MAX_USAGE_MB)) { toast.error(`${file.name} is larger than ${MAX_USAGE_MB} MB. Ask your lead for a file with only your rows (Split metrics).`); return false; }
    try {
      const res = await readUsageFile(file);
      if (!res.rows) { toast.error(`${file.name} has no user rows. Pick a GitHub Copilot usage export (NDJSON).`); return false; }
      const metrics = res.metrics.map((m) => ({ ...m, file: file.name }));
      commit((cur) => withUsageFile(cur, metrics, res.activity, fileEntry(file, "loaded", describeAdded({ users: res.metrics.length }))).next);
      // Kept so this file alone can be removed later; the same name again replaces it.
      setMyUsage((cur) => [...cur.filter((f) => f.name !== file.name), { name: file.name, metrics, activity: res.activity }]);
      track("usage-export-loaded");
      if (!quiet) toast.success(`Loaded usage from ${file.name}.`);
      // Lines left out are named, as in Files and data (PR #55 review).
      if (skippedCount(res.skipped)) toast.warning(`${file.name}: ${describeSkipped(res.skipped, "line")}`);
      return true;
    } catch {
      toast.error(`${file.name} could not be read. Pick a GitHub Copilot usage export (NDJSON).`);
      return false;
    }
  };
  // Your AI Fluency file, one per machine: kept in this tab, and in your profile file when you make or download it.
  // `have`: the files already loaded, passed in by "Load my files" so a second file from the same folder counts the first.
  const loadFluency = async (file: File, quiet = false, have = ownFluency(state.records, ownIds, myFluency)): Promise<FluencySummary | null> => {
    if (tooBig(file)) { toast.error(`${file.name} is larger than ${MAX_FILE_MB} MB. An AI Fluency file is much smaller: check that you picked the right file.`); return null; }
    try {
      const f = extractFluency(JSON.parse(await readTextFile(file)), file.name);
      if (!f.categories?.length && !f.values?.length) { toast.error(`No AI Fluency stages in ${file.name}. Open a profile file with "Open your profile file"; make a Fluency file with the command shown.`); return null; }
      if (have.some((x) => sameExport(x, f))) { if (!quiet) toast.error(`${file.name} is already loaded. Load the file from another machine instead.`); return null; }
      if (have.length >= MAX_MACHINES) { toast.error(`Up to ${MAX_MACHINES} files, one per machine.`); return null; }
      // The newest list, so two files picked quickly both stay (PR #55 review).
      setMyFluency((cur) => (cur.some((x) => sameExport(x, f)) ? cur : [...cur, f]));
      track("fluency-attached");
      if (!quiet) toast.success(`Read ${f.categories?.length ?? 0} categories from ${file.name}.`);
      return f;
    } catch {
      toast.error(`${file.name} could not be read as JSON.`);
      return null;
    }
  };
  // "Load my files" (decision 183): the folder the kit fills, every file sorted by what is inside it. Your newest
  // profile file opens (the same checks as "Open your profile file"); older ones of the same profile add their results.
  const loadMyFiles = async (files: File[]) => {
    const sorted = await sortMyFiles(files);
    const done: string[] = [];
    const notHere: string[] = [];
    // The profile opened here, so its own AI Fluency files count before the folder's (PR #61 review).
    let opened: Response | undefined;
    if (sorted.profiles.length) {
      const read: { r: Response; time: number }[] = [];
      for (const file of sorted.profiles) {
        try {
          const json: unknown = JSON.parse(await file.text());
          const res = parseHubJson(json, `own-${Date.now().toString(36)}`);
          if (res.error || res.settings || res.profiles.length !== 1) { notHere.push(file.name); continue; }
          const stamp = json && typeof json === "object" ? (json as Record<string, unknown>).exportedAt : undefined;
          const at = typeof stamp === "string" ? Date.parse(stamp) : NaN;
          read.push({ r: res.profiles[0], time: Number.isNaN(at) ? file.lastModified : at });
        } catch { notHere.push(file.name); }
      }
      read.sort((a, b) => b.time - a.time);
      // Your handle, saved on this device or in a profile already open, picks your files first; otherwise the newest is asked about.
      const mine = readSavedHandle() || own?.handle || "";
      const first = (mine && read.find((x) => x.r.handle && handleKey(x.r.handle, suffix) === handleKey(mine, suffix))) || read[0];
      if (first && (await isOwnProfile(first.r))) {
        const same = (r: Response) => r.id === first.r.id || (!!r.handle && !!first.r.handle && handleKey(r.handle, suffix) === handleKey(first.r.handle, suffix));
        const older = read.filter((x) => x !== first && same(x.r));
        const added = mergeChecks(...older.map((x) => x.r.checks)).filter((c) => !(first.r.checks ?? []).some((k) => k.date === c.date));
        openOwn(first.r);
        opened = first.r;
        if (added.length) setMyChecks(mergeChecks(myChecks, added));
        track("profile-file-opened");
        done.push(`your profile file${added.length ? ` (with ${countOf(added.length, "older result", "older results")})` : ""}`);
        const others = read.length - 1 - older.length;
        if (others) notHere.push(countOf(others, "profile file of someone else", "profile files of someone else"));
      } else if (read.length) {
        notHere.push(countOf(read.length, "profile file", "profile files"));
      }
    }
    if (sorted.fluency.length) {
      if (!fluencyOn) notHere.push(`${countOf(sorted.fluency.length, "AI Fluency file", "AI Fluency files")} (AI Fluency is off for your Circle)`);
      else {
        let have = [...ownFluency(state.records, ownIds, myFluency), ...(opened?.fluency ?? [])];
        let n = 0;
        for (const file of sorted.fluency) {
          const f = await loadFluency(file, true, have);
          if (f) { have = [...have, f]; n++; }
        }
        if (n) done.push(countOf(n, "AI Fluency file", "AI Fluency files"));
      }
    }
    let usage = 0;
    for (const file of sorted.usage) if (await loadUsage(file, true)) usage++;
    if (usage) done.push(countOf(usage, "usage export", "usage exports"));
    if (sorted.teampacks.length) notHere.push(`${countOf(sorted.teampacks.length, "team pack", "team packs")} (load ${sorted.teampacks.length === 1 ? "it" : "them"} in Files & data)`);
    notHere.push(...sorted.other);
    track("my-files-loaded");
    if (done.length) toast.success(`Loaded ${listOf(done)}.`);
    else toast.error(`No file for this page in that folder. Make them with the kit: ask your agent to "gather my files for Copilot Value Hub".`);
    if (notHere.length) toast.info(`Not used on this page: ${listOf(notHere)}.`);
  };
  // Files loaded here that are still on the page (Files and data can remove all usage).
  const shownUsage = liveUsage(myUsage, state.activity);
  const phaseProps = {
    phases, state: phaseState, demo, canType: !teamFile && !sample,
    onHandle: (h: string) => { saveHandle(h); setSavedHandle(h); },
  };
  const removeUsage = (name: string) => {
    const removed = shownUsage.find((f) => f.name === name);
    if (!removed) return;
    // Only files still on the page can bring a day back (PR #57 review).
    const remaining = shownUsage.filter((f) => f !== removed);
    commit((cur) => withoutUsageFile(cur, removed, remaining));
    setMyUsage(() => remaining);
    toast.success(`${name} removed.`);
  };
  const fluencyFiles = demo ? [] : myFluency;
  const fluencyLoaded = fluencyFromProfile.length + fluencyFiles.length > 0;
  // Your tips read only the 14 answers, More questions and your own files (B5a PR 2, ADR-0057).
  const tipData: TipData | undefined = latest && {
    check: checks[checks.length - 1].answers, more, days: mine,
    fluency: fluencyOn ? mergeFluency([...fluencyFromProfile, ...fluencyFiles]) : undefined, fluencyOn,
    quadrant: latest.quadrant?.id, fluencyScore: latest.fluency,
  };
  const setMarks = (tipMarks: Record<string, "done" | "skip">) => {
    if (!own) return;
    commit((cur) => ({ ...cur, records: cur.records.map((x) => (x.id === own.id ? { ...x, tipMarks: Object.keys(tipMarks).length ? tipMarks : undefined } : x)) }));
  };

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

      {idle && !latest && (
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

      {latest && idle && (
        <>
          <ResultCard r={latest} demo={demo} onSharpen={canSharpen ? () => setMode("sharpen") : undefined} onAgain={canAgain ? () => setMode("quick") : undefined}
            fillNote={fluencyOn && !fluencyLoaded && !demo ? "Add your AI Fluency file in Your files to see your stage in each AI Fluency category here." : undefined}
            firstNote={change || demo ? undefined : `This is your first result. Keep it in your profile file below; next time, open the file here to see what changed. ${nextResultLine(latest.date, today())}`} />
          {/* The tips right under the result, so they are seen first (Mohamed, 9 Dec), with the learning habit beside them. */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3 items-start">
            <div className="md:col-span-2">
              {tipData && <TipsCard data={tipData} marks={(sample ?? own)?.tipMarks ?? {}} profileId={own?.id} onMarks={own && !demo ? setMarks : undefined} demo={demo} />}
            </div>
            <LearningCard />
          </div>
        </>
      )}
      {/* The answer first, then what sets it up (DESIGN.md, Layout): measured cards once they have data. */}
      {idle && phases && <PhaseCard {...phaseProps} />}
      {/* Your goal and, with two results, the change: two across, so no long run of full-width cards (DESIGN.md). */}
      {idle && (latest || phases || demo) && (
        <div className={cn("grid grid-cols-1 items-start gap-6", ((latest && change) || !latest) && "md:grid-cols-2")}>
          <GoalCard goal={goal} current={phases?.reach?.phase} demo={demo} today={today()}
            onSet={(phase) => { setMyGoal({ phase, set: today() }); track("phase-goal-set"); }} onClear={() => setMyGoal(null)} />
          {latest && change && <ChangeCard change={change} latestDay={latest.date} today={today()} demo={demo} />}
          {!latest && <LearningCard />}
        </div>
      )}
      {idle && fluencyOn && fluencyLoaded && <FluencyCard fromProfile={fluencyFromProfile} files={fluencyFiles} demo={demo} />}
      {mode === "idle" && (latest || demo) && <MoreQuestionsCard answers={more} demo={demo} onSave={demo ? undefined : saveMore} onEditing={setMoreOpen} />}
      {/* Usage is loaded but your rows need a handle or your profile: the card asks, next to "Your files". */}
      {idle && !phases && phaseState !== "no-usage" && <PhaseCard {...phaseProps} />}
      {/* The one place that names and loads every file (U1): after the answer, the same in every state (DESIGN.md). */}
      {idle && !demo && (
        <YourFilesCard own={own} results={checks.length} onFolder={(files) => void loadMyFiles(files)}
          openProfile={<OpenOwnProfile onOpen={openOwn} sharedId={sharedId} suffix={state.settings.handleSuffix} size="sm" />}
          fluency={fluencyOn ? { fromProfile: fluencyFromProfile.length, files: myFluency, onLoad: (f) => void loadFluency(f), onRemove: (i) => setMyFluency((cur) => cur.filter((_, k) => k !== i)) } : undefined}
          usage={{ files: shownUsage.map((f) => f.name), elsewhere: state.activity.length > 0 && !shownUsage.length, onLoad: (f) => void loadUsage(f), onRemove: removeUsage }} />
      )}

      {!demo && !moreOpen && (
        <section aria-labelledby="me-keep-h" className="space-y-3 rounded-lg border p-4 sm:p-5">
          <div className="space-y-1">
            <h2 id="me-keep-h" className="text-base font-semibold">{latest ? "Keep your result" : "More about you"}</h2>
            <p className="text-sm text-muted-foreground">
              {latest
                ? "This browser doesn't keep your answers. Your profile file keeps your results for next time. The app never shows them to your lead, and you choose whether to send the file to anyone."
                : "Been here before? Open your profile file in Your files to see your last result and, after you answer again, what changed."}
            </p>
          </div>
          {/* An invite set a Circle: say who sees what before anything is shared (ADR-0010). The form that said it is gone (B5a PR 2). */}
          {state.settings.circleName && (
            <section aria-labelledby="me-who-h" className="rounded-md bg-muted p-3 text-sm">
              <h3 id="me-who-h" className="font-medium">Who sees your answers</h3>
              <p className="max-w-prose">{audienceText(state.settings.circleName, state.settings.visibility, state.settings.minTeam, state.settings.costs)}</p>
            </section>
          )}
          {latest && !own && <MakeProfileForm team={state.settings.circleTeam} handle={readSavedHandle()} askHandle={!teamFile} onMake={makeProfile} />}
          {latest && own && (
            <ProfileFileDialog r={own} settings={state.settings} canEdit
              onUpdate={(r) => commit((cur) => ({ ...cur, records: cur.records.map((x) => (x.id === r.id ? r : x)) }))} />
          )}
        </section>
      )}

      <BoardLinks current="me" />
    </div>
  );
}
