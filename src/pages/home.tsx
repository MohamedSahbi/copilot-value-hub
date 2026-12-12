import { Suspense, lazy, useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OnThisPage } from "@/components/on-this-page";
import { DEMO_PROFILE_ID, addDemo, hasDemo, isSample, nothingLoaded, removeDemo } from "@/data/demo";
import { DemoBanner, Landing, type StartTab } from "@/features/landing";
import { withUsageFile } from "@/data/with-usage";
import { useHub } from "@/features/hub-context";
import { EXPLORE_TABS } from "@/data/boards";
import { LoadingState } from "@/components/states";
import { countPage, track, type PageId } from "@/lib/stats";
import { pendingAnchor } from "@/lib/anchor";

// Every tab loads on first open, so the first screen does not wait for the file readers (zod) or the forms
// (step 5 bundle split). The old Team board and Investment left in B5b: `/team` and `/value` do their job.
const SplitMetrics = lazy(() => import("@/features/split-metrics").then((m) => ({ default: m.SplitMetrics })));
const SettingsView = lazy(() => import("@/features/settings-view").then((m) => ({ default: m.SettingsView })));
const DataView = lazy(() => import("@/features/data-view").then((m) => ({ default: m.DataView })));

function Tab({ children }: { children: ReactNode }) {
  return <Suspense fallback={<LoadingState />}>{children}</Suspense>;
}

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
  const [tab, setTab] = useState<string>(askedTab ?? "data");
  // The landing page shows while nothing is loaded and the person hasn't picked a way in yet.
  // Someone who opens a section link already knows where they are going.
  const [entered, setEntered] = useState(() => !!askedTab || !!pendingAnchor());
  const landing = !entered && nothingLoaded(state);
  const demo = hasDemo(state);
  // Files picked or dropped on the landing page, read by Files & data once it opens.
  const [incoming, setIncoming] = useState<File[] | null>(null);
  // A fixed page name per tab, never the address: an invite in it names a Circle (ADR-0024).
  // Not while the demo opens `/team`: this page draws once more on its way out, and that is no page view.
  const leaving = useRef(false);
  useEffect(() => { if (!leaving.current) countPage(landing ? "start" : tab as PageId); }, [tab, landing]);
  const pageRef = useRef<HTMLDivElement>(null);

  // Switching between the landing page and the tabs removes the button that had focus: move focus to the
  // open tab, or to the landing page's heading, so keyboard and screen reader users keep their place.
  const refocus = useRef(false);
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    const target = landing ? document.getElementById("landing-h") : pageRef.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    target?.focus();
  }, [landing, tab, demo]);
  // "Start the self-assessment" now means `/me`'s questions (B5a PR 2).
  const start = (to: StartTab) => {
    if (to === "me") { navigate("/me"); return; }
    refocus.current = true; setEntered(true); setTab(to);
  };
  // The demo opens on the team lead's board, which the old Team board tab used to be.
  // Navigate first, so this page never draws (or counts) a tab on its way out.
  const startDemo = () => {
    leaving.current = true;
    navigate("/team");
    commit(addDemo);
    track("demo-opened");
  };
  const leaveDemo = () => {
    commit(removeDemo);
    setOwnIds((cur) => new Set([...cur].filter((id) => id !== DEMO_PROFILE_ID)));
    // Back to the landing page when nothing of the person's own is left.
    refocus.current = true;
    setEntered(false); setTab("data");
  };
  const loadFromLanding = (files: File[]) => { refocus.current = true; setIncoming(files); setEntered(true); setTab("data"); };

  if (landing) return <Landing circleName={settings.circleName} onStart={start} onFiles={loadFromLanding} onDemo={startDemo} />;

  return (
    <div ref={pageRef} className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:px-6">
      {demo && <DemoBanner onLeave={leaveDemo} />}
      <Tabs value={tab} onValueChange={setTab}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList aria-label="Views" className="flex flex-wrap group-data-[orientation=horizontal]/tabs:h-auto">
            <TabsTrigger value="split">Split metrics</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
            <TabsTrigger value="data">Files & data</TabsTrigger>
          </TabsList>
          <div className="flex items-center gap-3">
            {settings.circleName && <p className="text-sm font-medium">Circle: {settings.circleName}</p>}
          </div>
        </div>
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
    </div>
  );
}
