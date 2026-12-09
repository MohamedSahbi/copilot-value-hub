import { Suspense, lazy, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OnThisPage } from "@/components/on-this-page";
import type { Response } from "@/data/assessment";
import { DEMO_PROFILE_ID, addDemo, hasDemo, isSample, nothingLoaded, removeDemo } from "@/data/demo";
import { DemoBanner, Landing, type StartTab } from "@/features/landing";
import { readInvite } from "@/data/circle";
import { matchUsage } from "@/data/matching";
import { countedRecords, roster } from "@/data/roster";
import { withUsageFile } from "@/data/with-usage";
import { Board } from "@/features/board";
import { ownFluency, ownProfiles, useHub } from "@/features/hub-context";
import { EXPLORE_TABS } from "@/data/boards";
import { LoadingState } from "@/components/states";
import { LeaderCheck } from "@/features/leader-check";
import { Button } from "@/components/ui/button";
import { countPage, track, type PageId } from "@/lib/stats";
import { pendingAnchor } from "@/lib/anchor";

// Every tab but the Team board loads on first open, so the first screen does not wait for the
// file readers (zod), the value chain charts or the forms (step 5 bundle split).
const Investment = lazy(() => import("@/features/investment").then((m) => ({ default: m.Investment })));
const Assessment = lazy(() => import("@/features/assessment-form").then((m) => ({ default: m.Assessment })));
const Profile = lazy(() => import("@/features/profile-view").then((m) => ({ default: m.Profile })));
const SplitMetrics = lazy(() => import("@/features/split-metrics").then((m) => ({ default: m.SplitMetrics })));
const SettingsView = lazy(() => import("@/features/settings-view").then((m) => ({ default: m.SettingsView })));
const DataView = lazy(() => import("@/features/data-view").then((m) => ({ default: m.DataView })));

function Tab({ children }: { children: ReactNode }) {
  return <Suspense fallback={<LoadingState />}>{children}</Suspense>;
}

const GUIDE_KEY = "cvh:leader-check-seen";
function guideSeen(): boolean { try { return localStorage.getItem(GUIDE_KEY) === "1"; } catch { return false; } }
function markGuideSeen() { try { localStorage.setItem(GUIDE_KEY, "1"); } catch { /* shown again next visit */ } }

export function HomePage() {
  const { search, pathname, state: navState } = useLocation();
  const navigate = useNavigate();
  // An invite opened here, or a tab another page asked for ("Start the self-assessment" on a board).
  const [invite] = useState(() => readInvite(search));
  // A board's "Try the demo" on "Where am I with AI?" opens the demo's sample profile.
  const [askedProfile] = useState(() => {
    const id = (navState as { profile?: unknown } | null)?.profile;
    return typeof id === "string" ? id : null;
  });
  const [askedTab] = useState(() => {
    const t = (navState as { tab?: unknown } | null)?.tab;
    return typeof t === "string" && (EXPLORE_TABS as readonly string[]).includes(t) ? t : undefined;
  });
  // The invite is read once: take it out of the address so a reload, bookmark or screenshot doesn't carry it.
  useEffect(() => {
    if (search) navigate(pathname, { replace: true });
  }, [search, pathname, navigate]);
  const { state, commit, ownIds, setOwnIds, myFluency } = useHub();
  const { records, settings } = state;
  // Profiles people shared, not the built-in sample: a view switch after these are loaded needs a confirm (ADR-0010).
  const realProfiles = records.filter((r) => !isSample(r)).length;
  // Usage rows matched to profiles by handle, suffix and the lead's manual pairs (ADR-0021).
  const metrics = useMemo(() => matchUsage(state.metrics, records, settings.handleSuffix, state.handleLinks).metrics, [state.metrics, records, settings.handleSuffix, state.handleLinks]);
  // The lead and direct reports (ADR-0033): who shared, and whether the lead's own answers count.
  const circle = useMemo(() => roster(records, settings), [records, settings]);
  const counted = useMemo(() => countedRecords(records, settings), [records, settings]);
  const reports = circle.active ? { shared: circle.shared.length, total: circle.shared.length + circle.waiting.length } : undefined;
  // Someone who opens an invite link came to fill in the assessment.
  // A Self-assessment section link opened in a new tab lands on that tab too.
  const [tab, setTab] = useState(askedTab ?? (invite || pendingAnchor()?.startsWith("sec-") ? "fill" : "board"));
  // The landing page shows while nothing is loaded and the person hasn't picked a way in yet.
  // Someone who opens an invite or a section link already knows where they are going.
  const [entered, setEntered] = useState(() => !!invite || !!askedTab || !!pendingAnchor());
  const landing = !entered && nothingLoaded(state);
  const demo = hasDemo(state);
  // Files picked or dropped on the landing page, read by Files & data once it opens.
  const [incoming, setIncoming] = useState<File[] | null>(null);
  // A fixed page name per tab, never the address: an invite in it names a Circle (ADR-0024).
  useEffect(() => { countPage(landing ? "start" : tab as PageId); }, [tab, landing]);
  const [profileId, setProfileId] = useState<string | null>(askedProfile);
  const openProfile = (id: string) => { setProfileId(id); setTab("profile"); };
  const [seen, setSeen] = useState(guideSeen);
  const [guideOpen, setGuideOpen] = useState(false);
  const guideButton = useRef<HTMLButtonElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const onBoardTab = tab === "board" || tab === "invest";
  const showGuide = !landing && records.length > 0 && settings.leaderCheck && onBoardTab && (guideOpen || !seen);
  const closeGuide = () => { markGuideSeen(); setSeen(true); setGuideOpen(false); };

  // Switching between the landing page and the tabs removes the button that had focus: move focus to the
  // open tab, or to the landing page's heading, so keyboard and screen reader users keep their place.
  // When the leader guide opens at the same time, it takes focus itself: the tab must not take it back (PR #28 review).
  const refocus = useRef(false);
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    if (showGuide) return;
    const target = landing ? document.getElementById("landing-h") : pageRef.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    target?.focus();
  }, [landing, tab, demo, showGuide]);
  const start = (to: StartTab) => { refocus.current = true; setEntered(true); setTab(to); };
  const startDemo = () => {
    commit(addDemo);
    refocus.current = true;
    setEntered(true); setTab("board");
    track("demo-opened");
  };
  const openDemoProfile = () => {
    // At team level Profile & tips opens only your own profile: the sample profile stands in for yours (ADR-0010).
    setOwnIds((cur) => new Set(cur).add(DEMO_PROFILE_ID));
    setProfileId(DEMO_PROFILE_ID); setTab("profile");
  };
  const leaveDemo = () => {
    commit(removeDemo);
    setOwnIds((cur) => new Set([...cur].filter((id) => id !== DEMO_PROFILE_ID)));
    if (profileId && isSample({ id: profileId })) setProfileId(null);
    // Back to the landing page when nothing of the person's own is left.
    refocus.current = true;
    setEntered(false); setTab("board");
  };
  const loadFromLanding = (files: File[]) => { refocus.current = true; setIncoming(files); setEntered(true); setTab("data"); };

  if (landing) return <Landing circleName={settings.circleName} onStart={start} onFiles={loadFromLanding} onDemo={startDemo} />;

  // What you gave on "Where am I with AI?": the full self-assessment starts from it (Mohamed, 9 Dec).
  const mine = ownProfiles(records, ownIds).at(-1);
  const startFromMe = mine || myFluency.length
    ? { name: mine?.name, handle: mine?.handle, email: mine?.email, team: mine?.team, fluency: ownFluency(records, ownIds, myFluency) }
    : undefined;
  const submit = (r: Response) => {
    const ok = commit((cur) => ({ ...cur, records: [...cur.records, r] }));
    if (ok) { toast.success("Saved. Here is your profile — download your profile file to share it."); track("assessment-saved"); }
    setOwnIds((cur) => new Set(cur).add(r.id));
    setProfileId(r.id); setTab("profile");
    return true;
  };

  return (
    <div ref={pageRef} className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:px-6">
      {demo && <DemoBanner onOpenProfile={openDemoProfile} onLeave={leaveDemo} />}
      <Tabs value={tab} onValueChange={setTab}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList aria-label="Views" className="flex flex-wrap group-data-[orientation=horizontal]/tabs:h-auto">
            <TabsTrigger value="board">Team board</TabsTrigger>
            <TabsTrigger value="invest">Investment</TabsTrigger>
            <TabsTrigger value="fill">Self-assessment</TabsTrigger>
            <TabsTrigger value="profile">Profile & tips</TabsTrigger>
            <TabsTrigger value="split">Split metrics</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
            <TabsTrigger value="data">Files & data</TabsTrigger>
          </TabsList>
          <div className="flex items-center gap-3">
            {settings.leaderCheck && onBoardTab && <Button ref={guideButton} variant="ghost" size="sm" onClick={() => setGuideOpen(true)}>Before you read this board</Button>}
            {settings.circleName && <p className="text-sm font-medium">Circle: {settings.circleName}</p>}
          </div>
        </div>
        <TabsContent value="board" className="pt-3"><Board onDemo={demo ? undefined : startDemo} records={counted} metrics={metrics} settings={settings} onOpenProfile={openProfile} reports={reports} leadLeftOut={counted.length < records.length} /></TabsContent>
        <TabsContent value="invest" className="pt-3"><Tab><Investment records={counted} metrics={metrics} settings={settings} costs={state.costs} onCosts={(costs) => commit((cur) => ({ ...cur, costs }))} /></Tab></TabsContent>
        <TabsContent value="fill" className="pt-3"><Tab><Assessment records={records} settings={settings} onSubmit={submit} start={startFromMe} /></Tab></TabsContent>
        <TabsContent value="profile" className="pt-3"><Tab><Profile onOpenDemo={demo ? openDemoProfile : undefined} records={records} metrics={metrics} settings={settings} ownIds={ownIds} selectedId={profileId} onSelect={setProfileId}
          onUpdate={(r) => commit((cur) => ({ ...cur, records: cur.records.map((x) => (x.id === r.id ? r : x)) }))}
          onOpenOwn={(r) => {
            commit((cur) => ({ ...cur, records: [...cur.records.filter((x) => x.id !== r.id), r] }));
            setOwnIds((cur) => new Set(cur).add(r.id));
            setProfileId(r.id);
          }} /></Tab></TabsContent>
        <TabsContent value="split" className="pt-3"><Tab>
          <SplitMetrics records={records} circleName={settings.circleName} onLoad={(m, activity, entry) => {
            let based: string[] = [];
            const ok = commit((cur) => {
              // The slice goes through the same adapter and baselines as Files & data (ADR-0042).
              const { next, baselinesSet } = withUsageFile(cur, m, activity, entry);
              based = baselinesSet;
              return next;
            });
            return ok ? based : null;
          }} />
        </Tab></TabsContent>
        <TabsContent value="settings" className="pt-3"><Tab><SettingsView settings={settings} profileCount={realProfiles} records={records} onChange={(s) => commit((cur) => ({ ...cur, settings: s }))} /></Tab></TabsContent>
        <TabsContent value="data" className="pt-3"><Tab><DataView incoming={incoming} onIncomingRead={() => setIncoming(null)} state={state} commit={commit} onOpenProfile={openProfile} realProfiles={realProfiles} /></Tab></TabsContent>
      </Tabs>
      <OnThisPage root={pageRef} tab={tab} />
      <LeaderCheck open={showGuide} onClose={closeGuide} returnFocusTo={guideButton} />
    </div>
  );
}
