import { Suspense, lazy, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OnThisPage } from "@/components/on-this-page";
import { DEMO_PROFILE_ID, addDemo, hasDemo, isSample, nothingLoaded, removeDemo } from "@/data/demo";
import { DemoBanner, Landing, type StartTab } from "@/features/landing";
import { matchUsage } from "@/data/matching";
import { countedRecords, roster } from "@/data/roster";
import { withUsageFile } from "@/data/with-usage";
import { Board } from "@/features/board";
import { useHub } from "@/features/hub-context";
import { EXPLORE_TABS } from "@/data/boards";
import { LoadingState } from "@/components/states";
import { LeaderCheck } from "@/features/leader-check";
import { Button } from "@/components/ui/button";
import { countPage, track, type PageId } from "@/lib/stats";
import { pendingAnchor } from "@/lib/anchor";

// Every tab but the Team board loads on first open, so the first screen does not wait for the
// file readers (zod), the value chain charts or the forms (step 5 bundle split).
const Investment = lazy(() => import("@/features/investment").then((m) => ({ default: m.Investment })));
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
  // A tab another page asked for. Invite links open `/me` (B5a).
  const [askedTab] = useState(() => {
    const t = (navState as { tab?: unknown } | null)?.tab;
    return typeof t === "string" && (EXPLORE_TABS as readonly string[]).includes(t) ? t : undefined;
  });
  // Nothing in the address is kept, so a reload, bookmark or screenshot doesn't carry it.
  useEffect(() => {
    if (search) navigate(pathname, { replace: true });
  }, [search, pathname, navigate]);
  const { state, commit, setOwnIds } = useHub();
  const { records, settings } = state;
  // Profiles people shared, not the built-in sample: a view switch after these are loaded needs a confirm (ADR-0010).
  const realProfiles = records.filter((r) => !isSample(r)).length;
  // Usage rows matched to profiles by handle, suffix and the lead's manual pairs (ADR-0021).
  const metrics = useMemo(() => matchUsage(state.metrics, records, settings.handleSuffix, state.handleLinks).metrics, [state.metrics, records, settings.handleSuffix, state.handleLinks]);
  // The lead and direct reports (ADR-0033): who shared, and whether the lead's own answers count.
  const circle = useMemo(() => roster(records, settings), [records, settings]);
  const counted = useMemo(() => countedRecords(records, settings), [records, settings]);
  const reports = circle.active ? { shared: circle.shared.length, total: circle.shared.length + circle.waiting.length } : undefined;
  const [tab, setTab] = useState<string>(askedTab ?? "board");
  // The landing page shows while nothing is loaded and the person hasn't picked a way in yet.
  // Someone who opens a section link already knows where they are going.
  const [entered, setEntered] = useState(() => !!askedTab || !!pendingAnchor());
  const landing = !entered && nothingLoaded(state);
  const demo = hasDemo(state);
  // Files picked or dropped on the landing page, read by Files & data once it opens.
  const [incoming, setIncoming] = useState<File[] | null>(null);
  // A fixed page name per tab, never the address: an invite in it names a Circle (ADR-0024).
  useEffect(() => { countPage(landing ? "start" : tab as PageId); }, [tab, landing]);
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
  // "Start the self-assessment" now means `/me`'s questions (B5a PR 2).
  const start = (to: StartTab) => {
    if (to === "me") { navigate("/me"); return; }
    refocus.current = true; setEntered(true); setTab(to);
  };
  const startDemo = () => {
    commit(addDemo);
    refocus.current = true;
    setEntered(true); setTab("board");
    track("demo-opened");
  };
  const leaveDemo = () => {
    commit(removeDemo);
    setOwnIds((cur) => new Set([...cur].filter((id) => id !== DEMO_PROFILE_ID)));
    // Back to the landing page when nothing of the person's own is left.
    refocus.current = true;
    setEntered(false); setTab("board");
  };
  const loadFromLanding = (files: File[]) => { refocus.current = true; setIncoming(files); setEntered(true); setTab("data"); };

  if (landing) return <Landing circleName={settings.circleName} onStart={start} onFiles={loadFromLanding} onDemo={startDemo} />;

  return (
    <div ref={pageRef} className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:px-6">
      {demo && <DemoBanner onLeave={leaveDemo} />}
      <Tabs value={tab} onValueChange={setTab}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList aria-label="Views" className="flex flex-wrap group-data-[orientation=horizontal]/tabs:h-auto">
            <TabsTrigger value="board">Team board</TabsTrigger>
            <TabsTrigger value="invest">Investment</TabsTrigger>
            <TabsTrigger value="split">Split metrics</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
            <TabsTrigger value="data">Files & data</TabsTrigger>
          </TabsList>
          <div className="flex items-center gap-3">
            {settings.leaderCheck && onBoardTab && <Button ref={guideButton} variant="ghost" size="sm" onClick={() => setGuideOpen(true)}>Before you read this board</Button>}
            {settings.circleName && <p className="text-sm font-medium">Circle: {settings.circleName}</p>}
          </div>
        </div>
        <TabsContent value="board" className="pt-3"><Board onDemo={demo ? undefined : startDemo} records={counted} metrics={metrics} settings={settings} reports={reports} leadLeftOut={counted.length < records.length} /></TabsContent>
        <TabsContent value="invest" className="pt-3"><Tab><Investment records={counted} metrics={metrics} settings={settings} costs={state.costs} onCosts={(costs) => commit((cur) => ({ ...cur, costs }))} /></Tab></TabsContent>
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
        <TabsContent value="data" className="pt-3"><Tab><DataView incoming={incoming} onIncomingRead={() => setIncoming(null)} state={state} commit={commit} realProfiles={realProfiles} /></Tab></TabsContent>
      </Tabs>
      <OnThisPage root={pageRef} tab={tab} />
      <LeaderCheck open={showGuide} onClose={closeGuide} returnFocusTo={guideButton} />
    </div>
  );
}
