import { Suspense, lazy, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OnThisPage } from "@/components/on-this-page";
import { DEFAULT_SETTINGS, normalizeSettings, type HubSettings, type Response } from "@/data/assessment";
import { DEMO_PROFILE_ID, addDemo, hasDemo, isSample, nothingLoaded, removeDemo } from "@/data/demo";
import { DemoBanner, Landing, type StartTab } from "@/features/landing";
import { readSavedSettings, saveSettings } from "@/lib/device";
import { readInvite, sameCircle, type CircleInvite } from "@/data/circle";
import { useConfirm } from "@/hooks/use-confirm";
import { matchUsage } from "@/data/matching";
import { countedRecords, roster } from "@/data/roster";
import { EMPTY_COSTS } from "@/data/costs";
import { addFileEntries } from "@/data/file-history";
import { Board } from "@/features/board";
import type { Commit, HubState } from "@/features/data-view";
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

// Data lives in memory only and is gone when the tab closes (ADR-0022).
// Only preferences use localStorage: the handle, "guide seen" and the Circle settings.
// An invite link sets the Circle name, view, smallest group and sections (ADR-0008, ADR-0010, ADR-0015, ADR-0032).
/** The settings an invite sets: the Circle name, team, view, smallest group and sections. */
function withInvite(base: HubSettings, invite: CircleInvite): HubSettings {
  return normalizeSettings({
    ...base, circleName: invite.name, circleTeam: invite.team, visibility: invite.visibility, minTeam: invite.minTeam,
    enabled: Object.fromEntries(Object.keys(DEFAULT_SETTINGS.enabled).map((k) => [k, !invite.off.includes(k)])),
  });
}

function useHubState(invite: CircleInvite | null) {
  // An invite to another Circle than the one this browser kept is not applied at once: HomePage asks first.
  const [saved] = useState(readSavedSettings);
  const otherCircle = !!invite && !!saved?.circleName && !sameCircle(saved.circleName, invite.name) ? saved.circleName : undefined;
  const [state, setState] = useState<HubState>(() => {
    const base = saved ?? DEFAULT_SETTINGS;
    const settings: HubSettings = invite && !otherCircle ? withInvite(base, invite) : base;
    // Empty until the person loads files, fills in the assessment or asks for the demo.
    return { records: [], metrics: [], settings, handleLinks: [], costs: EMPTY_COSTS, files: [] };
  });
  // Saved after every change, so a refresh keeps them. "Forget me" removes them.
  // Not on the first render, unless an invite was opened: opening the page alone writes nothing
  // (so "Forget me" stays forgotten), but a member who refreshes keeps their Circle once the address is cleared.
  const first = useRef(true);
  useEffect(() => {
    const skip = first.current && !invite;
    first.current = false;
    if (!skip) saveSettings(state.settings);
  }, [state.settings, invite]);
  // The latest state, so a change and what it reports (for example "costs for …" after loading packs) are worked out
  // at once, not later when React runs a deferred updater.
  const latest = useRef(state);
  const commit: Commit = (change) => {
    const next = change(latest.current);
    latest.current = next;
    setState(next);
    return true;
  };
  return { state, commit, otherCircle };
}

export function HomePage() {
  const { search, pathname } = useLocation();
  const navigate = useNavigate();
  const [invite] = useState(() => readInvite(search));
  // The invite is read once: take it out of the address so a reload, bookmark or screenshot doesn't carry it.
  useEffect(() => {
    if (search) navigate(pathname, { replace: true });
  }, [search, pathname, navigate]);
  const { state, commit, otherCircle } = useHubState(invite);
  const confirm = useConfirm();
  // Another Circle's invite would replace this browser's Circle settings: ask first (PR #19 review).
  const asked = useRef(false);
  useEffect(() => {
    if (!invite || !otherCircle || asked.current) return;
    asked.current = true;
    void confirm({
      title: `Join the Circle "${invite.name}"?`,
      description: `This browser is set up for the Circle "${otherCircle}". Joining replaces its name, team, view, the team size it hides and its sections on this device. No answers or files change.`,
      confirmLabel: `Join ${invite.name}`, cancelLabel: `Keep ${otherCircle}`,
    }).then((join) => {
      if (join) commit((cur) => ({ ...cur, settings: withInvite(cur.settings, invite) }));
    });
  }, [invite, otherCircle, confirm, commit]);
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
  const [tab, setTab] = useState(invite || pendingAnchor()?.startsWith("sec-") ? "fill" : "board");
  // The landing page shows while nothing is loaded and the person hasn't picked a way in yet.
  // Someone who opens an invite or a section link already knows where they are going.
  const [entered, setEntered] = useState(() => !!invite || !!pendingAnchor());
  const landing = !entered && nothingLoaded(state);
  const demo = hasDemo(state);
  // Files picked or dropped on the landing page, read by Files & data once it opens.
  const [incoming, setIncoming] = useState<File[] | null>(null);
  // A fixed page name per tab, never the address: an invite in it names a Circle (ADR-0024).
  useEffect(() => { countPage(landing ? "start" : tab as PageId); }, [tab, landing]);
  useEffect(() => { if (invite) track("invite-opened"); }, [invite]);
  const [profileId, setProfileId] = useState<string | null>(null);
  // Profiles filled in on this tab: the only ones Profile & tips opens at team level.
  const [ownIds, setOwnIds] = useState<ReadonlySet<string>>(() => new Set());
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
  const refocus = useRef(false);
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    const target = landing ? document.getElementById("landing-h") : pageRef.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    target?.focus();
  }, [landing, tab, demo]);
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
        <TabsContent value="fill" className="pt-3"><Tab><Assessment records={records} settings={settings} onSubmit={submit} /></Tab></TabsContent>
        <TabsContent value="profile" className="pt-3"><Tab><Profile onOpenDemo={demo ? openDemoProfile : undefined} records={records} metrics={metrics} settings={settings} ownIds={ownIds} selectedId={profileId} onSelect={setProfileId}
          onUpdate={(r) => commit((cur) => ({ ...cur, records: cur.records.map((x) => (x.id === r.id ? r : x)) }))}
          onOpenOwn={(r) => {
            commit((cur) => ({ ...cur, records: [...cur.records.filter((x) => x.id !== r.id), r] }));
            setOwnIds((cur) => new Set(cur).add(r.id));
            setProfileId(r.id);
          }} /></Tab></TabsContent>
        <TabsContent value="split" className="pt-3"><Tab>
          <SplitMetrics records={records} circleName={settings.circleName} onLoad={(m, entry) => commit((cur) => {
            const keys = new Set(m.map((x) => x.login.toLowerCase()));
            return { ...cur, metrics: [...cur.metrics.filter((x) => !keys.has(x.login.toLowerCase())), ...m], files: addFileEntries(cur.files, [entry]) };
          })} />
        </Tab></TabsContent>
        <TabsContent value="settings" className="pt-3"><Tab><SettingsView settings={settings} profileCount={realProfiles} records={records} onChange={(s) => commit((cur) => ({ ...cur, settings: s }))} /></Tab></TabsContent>
        <TabsContent value="data" className="pt-3"><Tab><DataView incoming={incoming} onIncomingRead={() => setIncoming(null)} state={state} commit={commit} onOpenProfile={openProfile} realProfiles={realProfiles} /></Tab></TabsContent>
      </Tabs>
      <OnThisPage root={pageRef} tab={tab} />
      <LeaderCheck open={showGuide} onClose={closeGuide} returnFocusTo={guideButton} />
    </div>
  );
}
