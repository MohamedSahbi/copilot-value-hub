import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { DEFAULT_SETTINGS, normalizeSettings, type Answers, type HubSettings, type Response } from "@/data/assessment";
import { mergeChecks, type SelfCheck } from "@/data/self-check";
import { isSample } from "@/data/demo";
import type { PhaseGoal } from "@/data/my-phase";
import { sameExport, type FluencySummary } from "@/data/fluency";
import { MAX_MACHINES } from "@/data/schemas";
import type { LoadedUsage } from "@/data/with-usage";
import { readInvite, sameCircle, type CircleInvite } from "@/data/circle";
import { EMPTY_COSTS } from "@/data/costs";
import type { Commit, HubState } from "@/features/data-view";
import { useConfirm } from "@/hooks/use-confirm";
import { readSavedSettings, saveSettings } from "@/lib/device";
import { track } from "@/lib/stats";

// What is loaded lives here, above the routes, so moving between the first visit, the boards, Reference and
// today's views keeps it. Still in memory only: it is gone when the tab closes (ADR-0022).
// Only preferences use localStorage: the handle, "guide seen" and the Circle settings.

/**
 * The settings an invite sets: the Circle name, team, view, smallest team, sections and the cost switch (ADR-0008, ADR-0010,
 * ADR-0015, ADR-0040, ADR-0044). An older link that does not say whether cost is on keeps the switch of the Circle already
 * saved here, so a lead opening their own older link never turns cost off without being told; for another Circle it is off.
 */
export function withInvite(base: HubSettings, invite: CircleInvite): HubSettings {
  const same = !!base.circleName && sameCircle(base.circleName, invite.name);
  return normalizeSettings({
    ...base, circleName: invite.name, circleTeam: invite.team, visibility: invite.visibility, minTeam: invite.minTeam,
    enabled: Object.fromEntries(Object.keys(DEFAULT_SETTINGS.enabled).map((k) => [k, !invite.off.includes(k)])),
    costs: invite.costs ?? (same && base.costs),
  });
}

export interface Hub {
  state: HubState;
  commit: Commit;
  /** Profiles filled in or opened as one's own in this tab: the only ones Profile & tips opens at team level. */
  ownIds: ReadonlySet<string>;
  setOwnIds: (change: (cur: ReadonlySet<string>) => ReadonlySet<string>) => void;
  /** "Not now" to the Circle question from loaded files: not asked again in this tab (PR #44 review). Memory only. */
  circleOfferDeclined: boolean;
  declineCircleOffer: () => void;
  /** Results answered on "Where am I with AI?" in this tab (B1). Memory only, like everything loaded. */
  myChecks: readonly SelfCheck[];
  setMyChecks: (checks: readonly SelfCheck[]) => void;
  /** A phase goal set or cleared on "Where am I with AI?" in this tab (D-10). Undefined: not touched here; null: cleared. */
  myGoal: PhaseGoal | null | undefined;
  setMyGoal: (goal: PhaseGoal | null | undefined) => void;
  /** AI Fluency files loaded on "Where am I with AI?" in this tab: they go in your profile file when you make or download it. Memory only. */
  myFluency: readonly FluencySummary[];
  /** "More questions" answered on "Where am I with AI?" before a profile exists in this tab (B5a). Memory only. */
  myMore: Answers;
  setMyMore: (answers: Answers) => void;
  /** Usage files loaded on "Where am I with AI?" in this tab, so each can be removed on its own. Memory only. */
  myUsage: readonly LoadedUsage[];
  setMyUsage: (change: (cur: readonly LoadedUsage[]) => readonly LoadedUsage[]) => void;
  setMyFluency: (change: (cur: readonly FluencySummary[]) => readonly FluencySummary[]) => void;
}

/** Your AI Fluency files, one per machine: those in your own profiles, then those loaded in this tab. The same export once. */
export function ownFluency(records: readonly Response[], ownIds: ReadonlySet<string>, myFluency: readonly FluencySummary[]): FluencySummary[] {
  const all: FluencySummary[] = [];
  for (const f of [...ownProfiles(records, ownIds).flatMap((r) => r.fluency ?? []), ...myFluency]) {
    const i = all.findIndex((x) => sameExport(x, f));
    if (i >= 0) all.splice(i, 1);
    all.push(f);
  }
  return all.slice(-MAX_MACHINES);
}

/** Your phase goal: the one set or cleared in this tab, else the newest of your own profiles'. */
export function ownGoal(records: readonly Response[], ownIds: ReadonlySet<string>, myGoal: PhaseGoal | null | undefined): PhaseGoal | undefined {
  if (myGoal !== undefined) return myGoal ?? undefined;
  return ownProfiles(records, ownIds).map((r) => r.phaseGoal).filter((g): g is PhaseGoal => !!g).sort((a, b) => a.set.localeCompare(b.set)).at(-1);
}

/** The person's own profiles in this tab, oldest first. The demo's sample profile is never one of them (PR #52 review). */
export function ownProfiles(records: readonly Response[], ownIds: ReadonlySet<string>): Response[] {
  return records.filter((r) => ownIds.has(r.id) && !isSample(r)).sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
}

/** Every result of the person's own: from their own profiles, then those answered in this tab (which win for a day). */
export function ownChecks(records: readonly Response[], ownIds: ReadonlySet<string>, myChecks: readonly SelfCheck[]): SelfCheck[] {
  return mergeChecks(...ownProfiles(records, ownIds).map((r) => r.checks), myChecks);
}

const HubContext = createContext<Hub | null>(null);

export function HubProvider({ children }: { children: ReactNode }) {
  const { search } = useLocation();
  // The invite in the address when the app opened. The page that opens it takes it out of the address.
  const [invite] = useState(() => readInvite(search));
  // An invite to another Circle than the one this browser kept is not applied at once: it asks first.
  const [saved] = useState(readSavedSettings);
  const otherCircle = !!invite && !!saved?.circleName && !sameCircle(saved.circleName, invite.name) ? saved.circleName : undefined;
  const [state, setState] = useState<HubState>(() => {
    const base = saved ?? DEFAULT_SETTINGS;
    const settings: HubSettings = invite && !otherCircle ? withInvite(base, invite) : base;
    // Empty until the person loads files, fills in the assessment or asks for the demo.
    return { records: [], metrics: [], settings, handleLinks: [], costs: EMPTY_COSTS, files: [], activity: [], repoActivity: [], scopes: [], delivery: [], stories: [] };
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
  const commit = useCallback<Commit>((change) => {
    const next = change(latest.current);
    latest.current = next;
    setState(next);
    return true;
  }, []);

  useEffect(() => { if (invite) track("invite-opened"); }, [invite]);
  // Another Circle's invite would replace this browser's Circle settings: ask first, once (PR #19 review).
  const confirm = useConfirm();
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

  const [ownIds, setOwnIds] = useState<ReadonlySet<string>>(() => new Set());
  const [circleOfferDeclined, setDeclined] = useState(false);
  const [myChecks, setMyChecks] = useState<readonly SelfCheck[]>([]);
  const [myGoal, setMyGoal] = useState<PhaseGoal | null | undefined>(undefined);
  const [myFluency, setMyFluency] = useState<readonly FluencySummary[]>([]);
  const [myMore, setMyMore] = useState<Answers>({});
  const [myUsage, setMyUsage] = useState<readonly LoadedUsage[]>([]);
  const hub: Hub = { myUsage, setMyUsage, state, commit, ownIds, setOwnIds, circleOfferDeclined, declineCircleOffer: () => setDeclined(true), myChecks, setMyChecks, myGoal, setMyGoal, myFluency, setMyFluency, myMore, setMyMore };
  return <HubContext.Provider value={hub}>{children}</HubContext.Provider>;
}

export function useHub(): Hub {
  const hub = useContext(HubContext);
  if (!hub) throw new Error("useHub needs a HubProvider");
  return hub;
}
