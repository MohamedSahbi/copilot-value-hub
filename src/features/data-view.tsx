import { hasDemo, mergeOverDemo, nothingLoaded, ownCosts, removeDemo } from "@/data/demo";
import { EMPTY_COSTS, currencyChoices, hasCostsOrClears, mergeCosts, type Costs } from "@/data/costs";
import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { FileSection } from "@/data/file-sections";
import { DEF } from "@/data/definitions";
import { toast } from "sonner";
import { Download, FileUp, Link2Off, PlayCircle, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/states";
import { LiveStatus } from "@/components/live-status";
import { useConfirm } from "@/hooks/use-confirm";
import type { HubSettings, Response } from "@/data/assessment";
import { MAX_FILE_MB, MAX_USAGE_MB, extractFluency, metricFor, packSettings, tooBig, parseHubJson, teamPack, type UserMetric } from "@/data/files";
import { kindOfText } from "@/data/my-files";
import { sameExport } from "@/data/fluency";
import { MAX_MACHINES } from "@/data/schemas";
import { cleanSuffix, emailKey, handleKey, matchUsage, personKey, setLink, type HandleLink } from "@/data/matching";
import { readUsageFile } from "@/data/read-usage";
import { addMember, cleanHandle, hasRoom, roster } from "@/data/roster";
import { describeSkipped, skippedCount } from "@/data/schemas";
import { FileButton, HowCalculated, StorageNote } from "@/features/shared";
import { TablePager, TableSearch, usePagedRows } from "@/components/table-pager";
import { download, slug, today } from "@/features/util";
import { parseCsv, toCsv } from "@/lib/csv";
import { track } from "@/lib/stats";
import { addFileEntries, fileEntry, outcomeFor, type Added, type FileEntry } from "@/data/file-history";
import { FileHistory } from "@/features/file-history";
import { circleQuestion, offerCircle, offerDetails, withCircle } from "@/data/circle-from-files";
import { ownFluency, useHub } from "@/features/hub-context";
import { mergeActivity, mergeRepoActivity, type DeliveryRecord, type RepoActivityDay, type ToolActivityDay } from "@/data/canonical";
import { deliveryAdapter, describeDelivery, isDeliveryCsv, mergeDelivery } from "@/data/delivery";
import { MAX_STORIES, mergeStories, type ValueStory } from "@/data/stories";
import { newSecret, pickSecret } from "@/data/circle-code";
import { csvRowsToSendOn, packToSendOn } from "@/data/send-on";
import { SavePackDialog } from "@/features/save-pack-dialog";
import { activityForPack, teamScopes, type Scope } from "@/data/scope";
import { withRepoDays, withUsage } from "@/data/with-usage";
import { phaseNotes } from "@/data/usage-notes";

/** `files`: the files loaded in this tab, newest first. Memory only: never saved, never in a pack or export (ADR-0022). */
/**
 * `activity`, `scopes` and `secret` (A0): canonical usage days, teams with their baselines, and the Circle's secret.
 * Memory only, and in the team pack the lead keeps (ADR-0022, ADR-0039, ADR-0045).
 */
export interface HubState {
  records: Response[]; metrics: UserMetric[]; settings: HubSettings; handleLinks: HandleLink[]; costs: Costs; files: FileEntry[];
  activity: ToolActivityDay[]; scopes: Scope[]; secret?: string;
  /** Repository days from GitHub's repository-level report, for `/project` (B4). No person in them. */
  repoActivity: RepoActivityDay[];
  /** Team-week delivery rows from the delivery file (O1). Memory only, and in both team packs (B3b). */
  delivery: DeliveryRecord[];
  /** Value stories (OC-06, B3a): typed on `/value`, in memory and the team pack the lead keeps. */
  stories: ValueStory[];
  /** True while the secret was made on this page and never loaded: a secret from a pack then replaces it (ADR-0045). */
  secretMadeHere?: boolean;
  /** True once the secret went into a saved file (a pack or the CSV export), so replacing it is said out loud. */
  secretUsed?: boolean;
}
export type Commit = (change: (s: HubState) => HubState) => boolean;

/** Profiles with no GitHub handle and no work email have nothing to make a code from, so they stay out of what is sent on. */
const leftOutText = (n: number) => `${n} ${n === 1 ? "profile has" : "profiles have"} no GitHub handle or work email, so ${n === 1 ? "it was" : "they were"} left out: there is nothing to make a code from.`;

function mergeMetrics(cur: UserMetric[], add: UserMetric[]) {
  const keys = new Set(add.map((m) => m.login.toLowerCase()));
  return [...cur.filter((m) => !keys.has(m.login.toLowerCase())), ...add];
}

/** `realProfiles`: profiles people shared (not the sample); a view change from a team pack then needs a confirm (ADR-0010). */
/**
 * `onDemo`: "Try the demo", offered beside "Load files" while nothing is loaded. `split`: the card that splits the
 * company usage export per team, shown under its own entry. `initial`: the entry to open first.
 */
export function DataView({ state, commit, realProfiles, onDemo, split, initial = "all" }: {
  state: HubState; commit: Commit; realProfiles: number; onDemo: () => void; split: ReactNode; initial?: FileSection;
}) {
  const [section, setSection] = useState<FileSection>(initial);
  const { records, metrics, settings } = state;
  // Team level: files are listed so the lead can manage them, but no single scores or profiles (ADR-0010).
  const teamLevel = settings.visibility === "team";
  const confirm = useConfirm();
  const { circleOfferDeclined, declineCircleOffer, ownIds, myFluency, setMyFluency } = useHub();
  const [msg, setMsg] = useState("");
  const [seq, setSeq] = useState(0);
  const [skipNotes, setSkipNotes] = useState<string[]>([]);
  const announce = (m: string) => { setSeq((n) => n + 1); setMsg(m); };

  // The lead and direct reports (ADR-0033): who the lead is waiting for, and files from outside the list.
  const circle = useMemo(() => roster(records, settings), [records, settings]);
  const outsideIds = new Set(circle.outside.map((r) => r.id));
  const addToCircle = (who: { handle?: string; email?: string }) => {
    const label = who.handle || who.email;
    if (commit((cur) => ({ ...cur, settings: { ...cur.settings, members: addMember(cur.settings.members, who) } }))) announce(`${label} added to your direct reports.`);
  };
  const match = useMemo(() => matchUsage(metrics, records, settings.handleSuffix, state.handleLinks), [metrics, records, settings.handleSuffix, state.handleLinks]);
  const [suffix, setSuffix] = useState(settings.handleSuffix);
  // A loaded team pack can bring its own suffix: show it instead of the old one.
  const [shownSuffix, setShownSuffix] = useState(settings.handleSuffix);
  if (shownSuffix !== settings.handleSuffix) { setShownSuffix(settings.handleSuffix); setSuffix(settings.handleSuffix); }
  const suffixOk = !suffix.trim() || cleanSuffix(suffix) !== "";
  const saveSuffix = () => {
    if (!suffixOk) return;
    const clean = cleanSuffix(suffix);
    setSuffix(clean);
    if (clean !== settings.handleSuffix && commit((cur) => ({ ...cur, settings: { ...cur.settings, handleSuffix: clean } }))) announce(clean ? `Handles ending in ${clean} now match without it.` : "Handle ending removed.");
  };
  const pair = (login: string, handle: string) => {
    if (commit((cur) => ({ ...cur, handleLinks: setLink(cur.handleLinks, login, handle) }))) announce(handle ? `${login} paired with ${handle}.` : `Pair for ${login} removed.`);
  };
  // Profiles that a usage login can still be paired with: those with a handle and no usage row yet.
  const pairable = match.unmatchedProfiles.filter((r) => handleKey(r.handle));
  // Every file this page takes, what is loaded from it, and which boards it fills (B5c, "All files").
  const nothingYet = nothingLoaded(state) && !state.delivery.length && !state.repoActivity.length;
  const fluencyCount = ownFluency(records, ownIds, myFluency).length;
  const repoCount = new Set(state.repoActivity.map((d) => d.repo_key)).size;
  const usageDays = metrics.reduce((n, m) => Math.max(n, m.days), 0);
  const kinds = [
    { file: "Profile files, team packs and CSV exports", loaded: records.length ? `${records.length} ${records.length === 1 ? "profile" : "profiles"}` : "", fills: "Every board: who is in each team, and their answers" },
    { file: "GitHub usage export (NDJSON)", loaded: metrics.length ? `${metrics.length} users, ${usageDays} days` : "", fills: "Phases and credits on every board" },
    { file: "AI Fluency file", loaded: fluencyCount ? `${fluencyCount} on your own page` : "", fills: "Where am I with AI? only: it is about you" },
    { file: "Delivery file (CSV)", loaded: state.delivery.length ? describeDelivery(state.delivery).replace(/^delivery data for /, "") : "", fills: "Time to first review on How is my team doing?, and Is AI paying off?" },
    { file: "GitHub repository report (NDJSON)", loaded: repoCount ? `${repoCount} ${repoCount === 1 ? "repository" : "repositories"}` : "", fills: "How is AI helping my project?" },
  ];
  const deliveryTeams = new Set(state.delivery.map((r) => r.team_key)).size;
  const SECTIONS: { id: FileSection; label: string; count?: string }[] = [
    { id: "all", label: "All files" },
    { id: "profiles", label: "Profiles", count: records.length ? String(records.length) : undefined },
    { id: "usage", label: "Usage export", count: metrics.length ? String(metrics.length) : undefined },
    { id: "fluency", label: "AI Fluency", count: fluencyCount ? String(fluencyCount) : undefined },
    { id: "delivery", label: "Delivery data", count: deliveryTeams ? `${deliveryTeams} ${deliveryTeams === 1 ? "team" : "teams"}` : undefined },
    { id: "repos", label: "Repository report", count: repoCount ? String(repoCount) : undefined },
    { id: "split", label: "Split per team" },
  ];
  // The two long tables page at 10 rows (or 20) with a search box (Mohamed, 10 Dec).
  const profileRows = usePagedRows(records, (r) => [r.name, r.handle, r.email, r.role, r.team]);
  const sortedMetrics = useMemo(() => [...metrics].sort((a, b) => a.login.localeCompare(b.login)), [metrics]);
  const metricRows = usePagedRows(sortedMetrics, (m) => [m.login]);

  const onFiles = async (files: File[]) => {
    const profiles: Response[] = [];
    let newMetrics: UserMetric[] = [];
    let newSettings: HubSettings | undefined;
    let newLinks: HandleLink[] | undefined;
    let newCosts: Costs | undefined;
    let newActivity: ToolActivityDay[] = [];
    let newRepos: RepoActivityDay[] = [];
    let newScopes: Scope[] = [];
    let newDelivery: DeliveryRecord[] = [];
    let newStories: ValueStory[] = [];
    // Every secret the packs carry, in load order.
    const packSecrets: string[] = [];
    // Currency labels of the packs loaded now, as written: costs are never converted (decision 57).
    const packCurrencies = new Set<string>();
    const problems: string[] = [];
    const notes: string[] = [];
    // Per file for "Files loaded in this tab": what it added, and every reason, without the file name.
    const read: { file: File; added: Added; reasons: string[] }[] = [];
    // AI Fluency files this load adds, so one load of several files keeps the per-machine limit.
    const fluencyBatch: ReturnType<typeof extractFluency>[] = [];
    for (const [fi, file] of files.entries()) {
      const lower = file.name.toLowerCase();
      const added: Added = {};
      const reasons: string[] = [];
      read.push({ file, added, reasons });
      const problem = (m: string) => { reasons.push(m); problems.push(`${file.name}: ${m}`); };
      const note = (m: string) => { reasons.push(m); notes.push(`${file.name}: ${m}`); };
      try {
        const usageFile = lower.endsWith(".ndjson") || lower.endsWith(".jsonl");
        const limit = usageFile ? MAX_USAGE_MB : MAX_FILE_MB;
        if (tooBig(file, limit)) { problem(`larger than ${limit} MB, not loaded`); continue; }
        if (usageFile) {
          const res = await readUsageFile(file);
          if (!res.rows && !res.repos.length) problem("no user rows");
          if (skippedCount(res.skipped)) note(describeSkipped(res.skipped, "line"));
          newMetrics = mergeMetrics(newMetrics, res.metrics.map((m) => ({ ...m, file: file.name })));
          newActivity = mergeActivity(newActivity, res.activity);
          added.users = res.metrics.length;
          newRepos = mergeRepoActivity(newRepos, res.repos);
          added.repos = new Set(res.repos.map((d) => d.repo_key)).size;
          added.notes = phaseNotes(res.activity, res.warnings);
        } else if (lower.endsWith(".json")) {
          const text = await file.text();
          // An AI Fluency file is about one person: it goes to your own page, as "Load my files" there does (B5c).
          if (kindOfText(text) === "fluency") {
            const f = extractFluency(JSON.parse(text), file.name);
            const have = [...ownFluency(records, ownIds, myFluency), ...fluencyBatch];
            if (have.some((x) => sameExport(x, f))) { note("this AI Fluency file is already loaded"); continue; }
            if (have.length >= MAX_MACHINES) { problem(`up to ${MAX_MACHINES} AI Fluency files, one per machine`); continue; }
            fluencyBatch.push(f);
            setMyFluency((cur) => (cur.some((x) => sameExport(x, f)) ? cur : [...cur, f]));
            added.fluency = true;
            track("fluency-attached");
            continue;
          }
          const res = parseHubJson(JSON.parse(text), `imp-${Date.now().toString(36)}-${fi}`);
          if (res.error) { problem(res.error); continue; }
          // A pack with only cleared teams still counts: a newer clear empties older costs here.
          const packCosts = res.costs && hasCostsOrClears(res.costs) ? res.costs : undefined;
          if (!res.profiles.length && !res.metrics?.length && !packCosts) problem("no profiles found");
          if (skippedCount(res.skipped)) note(describeSkipped(res.skipped, "item"));
          profiles.push(...res.profiles);
          if (res.metrics) newMetrics = mergeMetrics(newMetrics, res.metrics);
          Object.assign(added, { profiles: res.profiles.length, users: res.metrics?.length, costs: !!packCosts, settings: !!res.settings });
          if (res.settings) newSettings = packSettings(res.settings, settings, res.missingSettings);
          if (res.handleLinks) newLinks = res.handleLinks;
          if (res.activity) newActivity = mergeActivity(newActivity, res.activity);
          if (res.repoActivity) newRepos = mergeRepoActivity(newRepos, res.repoActivity);
          if (res.scopes) newScopes = [...newScopes.filter((s) => !res.scopes!.some((n) => n.id === s.id)), ...res.scopes];
          if (res.secret) packSecrets.push(res.secret);
          if (res.stories) newStories = mergeStories(newStories, res.stories);
          if (res.delivery) newDelivery = mergeDelivery(newDelivery, res.delivery);
          // Several packs at once merge in turn: the newest costs per team win, whatever the order.
          if (packCosts) {
            newCosts = mergeCosts(newCosts ?? EMPTY_COSTS, packCosts, res.createdAt).costs;
            if (packCosts.currency) packCurrencies.add(packCosts.currency);
          }
        } else {
          if (!lower.endsWith(".csv")) { problem("use CSV (save Excel files as CSV first)"); continue; }
          const rows = parseCsv(await file.text());
          if (isDeliveryCsv(rows)) {
            // The delivery file: team-week rows, no people (O1, ADR-0050).
            const res = deliveryAdapter.read(rows);
            const got = res.delivery ?? [];
            if (!got.length) problem("no rows with a team and a week_start");
            const warned = Object.entries(res.warnings);
            if (warned.length) note(warned.map(([w, n]) => `${w}${n > 1 ? ` (${n} rows)` : ""}`).join(", "));
            newDelivery = mergeDelivery(newDelivery, got);
            if (got.length) added.delivery = describeDelivery(got);
            continue;
          }
          const res = parseHubJson(rows, `imp-${Date.now().toString(36)}-${fi}`);
          if (!res.profiles.length) problem("no rows with a known role and a team");
          else if (skippedCount(res.skipped)) note(describeSkipped(res.skipped, "row"));
          profiles.push(...res.profiles);
          added.profiles = res.profiles.length;
        }
      } catch {
        problem("could not be read");
      }
    }
    // Nothing to load means a pack's Circle settings are not applied either: list them only when the load goes ahead.
    const goesAhead = profiles.length > 0 || newMetrics.length > 0 || newRepos.length > 0 || !!newCosts || newDelivery.length > 0 || newStories.length > 0;
    const entries = read.map(({ file, added, reasons }) => {
      const { outcome, detail } = outcomeFor(goesAhead ? added : { ...added, settings: false }, reasons);
      return fileEntry(file, outcome, detail);
    });
    if (entries.length) commit((cur) => ({ ...cur, files: addFileEntries(cur.files, entries) }));
    // At most 50 value stories are kept: say so rather than drop the rest silently (PR #64 review).
    const storyIds = new Set([...state.stories, ...newStories].map((x) => x.id));
    if (storyIds.size > MAX_STORIES) notes.push(`only the newest ${MAX_STORIES} of ${storyIds.size} value stories are kept`);
    if (problems.length) toast.error(problems.join(" · "));
    if (notes.length) { toast.warning(notes.join(" · ")); setSkipNotes(notes); } else setSkipNotes([]);
    const fluencyAdded = read.filter((x) => x.added.fluency).length;
    if (fluencyAdded) {
      const m = `${fluencyAdded === 1 ? "Your AI Fluency file goes" : `${fluencyAdded} AI Fluency files go`} to your own page, Where am I with AI?: it is about you, not the team.`;
      toast.success(m);
      announce(m);
    }
    // A pack with costs only (no profiles or usage) still loads its costs.
    if (!goesAhead) return;
    // A page with no Circle yet is offered the one the loaded profiles were shared with. A Circle already set never changes here.
    // The profiles already on the page count too, so their members' choices are kept.
    // "Not now" holds for the rest of this tab, so loading more files doesn't ask again (PR #44 review).
    const all = [...state.records, ...profiles];
    const offered = newSettings || circleOfferDeclined ? undefined : offerCircle(settings, all);
    let tookCircle = false;
    if (offered) {
      const details = offerDetails(all, offered, settings.circleTeam);
      if (await confirm({ ...circleQuestion(offered, details), confirmLabel: `Use ${offered.name}`, cancelLabel: "Not now" })) { newSettings = withCircle(settings, offered, details.team); tookCircle = true; }
      else declineCircleOffer();
    }
    // No hidden switch (ADR-0010): a team pack that would change the view asks first.
    if (newSettings && !tookCircle && newSettings.visibility !== settings.visibility && (realProfiles > 0 || profiles.length > 0)) {
      const label = (v: string) => (v === "team" ? "team level" : "each person");
      const keep = !(await confirm({
        title: `This team pack is set to ${label(newSettings.visibility)}. Use it?`,
        description: `This page is set to ${label(settings.visibility)}. If you switch, tell your Circle first: people shared their profiles expecting what the invite said.`,
        confirmLabel: `Use ${label(newSettings.visibility)}`, cancelLabel: `Keep ${label(settings.visibility)}`,
      }));
      if (keep) newSettings = { ...newSettings, visibility: settings.visibility };
    }
    // Costs are typed in one currency and never converted: when a pack's label differs from this page's, show both and ask.
    let currency: string | undefined;
    // Only the person's own label counts: the demo's invented EUR is never weighed against a pack's.
    const pageCurrency = ownCosts(state.costs).currency;
    // Compared with each other too, so two packs loaded together on a fresh page also ask.
    const choices = newCosts ? currencyChoices(pageCurrency, packCurrencies) : [];
    const notConverted = "Costs are not converted, so teams in another currency give wrong totals: check the numbers per team after loading.";
    if (choices.length === 2) {
      const [first, second] = choices;
      const useSecond = await confirm({
        title: `Costs in ${first} and ${second}. Which label should this page use?`,
        description: `${pageCurrency.trim() ? `This page's costs are in ${first}` : `One pack's costs are in ${first}`}; the other's are in ${second}. ${notConverted}`,
        confirmLabel: `Use ${second}`, cancelLabel: `Keep ${first}`,
      });
      currency = useSecond ? second : first;
    } else if (choices.length > 2) {
      // More labels than a yes/no question can offer: keep the first, and say so once the load has gone through.
      currency = choices[0];
    }
    let merged: ReturnType<typeof mergeCosts> | undefined;
    let baselinesSet: string[] = [];
    let secretNote = "";
    const ok = commit((cur) => {
      const ids = new Set(profiles.map((p) => p.id));
      merged = newCosts ? mergeOverDemo(cur.costs, newCosts) : undefined;
      const records = [...cur.records.filter((c) => !ids.has(c.id)), ...profiles];
      const nextSettings = newSettings ?? cur.settings;
      const handleLinks = newLinks ? [...cur.handleLinks.filter((l) => !newLinks.some((n) => handleKey(n.login) === handleKey(l.login))), ...newLinks] : cur.handleLinks;
      const used = withUsage({ ...cur, records, settings: nextSettings, handleLinks }, newActivity, newScopes);
      baselinesSet = used.baselinesSet;
      // The Circle's secret: one that was loaded before stays, so codes keep lining up (ADR-0045). One made on this page
      // and never loaded gives way to the pack's. Packs with another secret are named, never used silently.
      const picked = pickSecret(cur, packSecrets);
      if (picked.other) secretNote = "a team pack from another Circle or an older setup has another Circle secret; this page keeps its own, so codes made later follow this page's";
      if (picked.replacedUsed) secretNote = "the team pack you loaded has your Circle's secret, so this page uses it from now on. Files you saved earlier on this page used a new one: their codes won't match. Save them again";
      return {
        ...withRepoDays(used.next, newRepos),
        records,
        metrics: mergeMetrics(cur.metrics, newMetrics),
        settings: nextSettings,
        // A label chosen here is the person's own, not the demo's.
        costs: merged ? (currency === undefined ? merged.costs : { ...merged.costs, currency, demoCurrency: undefined }) : cur.costs,
        handleLinks,
        delivery: mergeDelivery(cur.delivery, newDelivery),
        stories: mergeStories(cur.stories, newStories),
        secret: picked.secret,
        secretMadeHere: picked.madeHere,
        secretUsed: picked.secret === cur.secret ? cur.secretUsed : false,
      };
    });
    if (ok) {
      // The newest costs per team win; say which teams took the pack's and which kept the newer ones here.
      const parts = [profiles.length && `${profiles.length} profiles`, newMetrics.length && `usage metrics for ${newMetrics.length} users`, newDelivery.length && describeDelivery(newDelivery),
        newRepos.length && `pull requests for ${new Set(newRepos.map((d) => d.repo_key)).size} repositories (for "How is AI helping my project?")`, newSettings && "Circle settings",
        merged?.updated.length && `costs for ${merged.updated.join(", ")}`, merged?.cleared.length && `cleared costs for ${merged.cleared.join(", ")}`, merged?.kept.length && `newer costs already on this page kept for ${merged.kept.join(", ")}`].filter(Boolean);
      // Costs for a team with no profile here load but show nowhere yet: say so in the same message.
      const known = new Set([...state.records, ...profiles].map((r) => r.team));
      const waiting = (merged?.updated ?? []).filter((t) => !known.has(t));
      if (waiting.length) parts.push(`no profiles from ${waiting.join(", ")} yet, so their costs show once those are loaded`);
      if (baselinesSet.length) parts.push(`a baseline for ${baselinesSet.join(", ")}: later usage exports are compared with this one`);
      if (secretNote) toast.warning(secretNote.charAt(0).toUpperCase() + secretNote.slice(1) + ".");
      toast.success(`Loaded ${parts.join(", ")}`);
      if (choices.length > 2) {
        // Point to where the label can change, in both states of the "Costs per team" switch.
        const where = (newSettings ?? settings).costs
          ? "Change the currency label under the costs on Is AI paying off? if needed."
          : "Costs per team are switched off for this Circle: switch them on in Settings to see or change the currency label.";
        toast.warning(`Costs in ${choices.slice(0, -1).join(", ")} and ${choices[choices.length - 1]}. This page keeps ${choices[0]}. ${where} ${notConverted}`);
      }
      track(newMetrics.length ? "usage-export-loaded" : newDelivery.length ? "delivery-file-loaded" : "files-loaded");
      announce(`Loaded ${parts.join(", ")}.`);
    }
  };

  const name = slug(settings.circleName || "circle");
  // Exports hold only the person's own data, never the demo's invented people, usage or costs.
  const demoOn = hasDemo(state);
  const own = demoOn ? removeDemo(state) : state;
  // The Circle's secret is made the first time a file with codes or a pack is saved, and kept in the pack from then on
  // (ADR-0045). It is marked as used, so a pack loaded later with another secret can say the earlier files no longer match.
  const secretForFiles = () => {
    const secret = state.secret ?? newSecret();
    commit((cur) => (cur.secret ? (cur.secretUsed ? cur : { ...cur, secretUsed: true }) : { ...cur, secret, secretMadeHere: true, secretUsed: true }));
    return state.secret ?? secret;
  };
  const packExtra = (secret: string) => {
    const teams = new Set(own.records.map((r) => r.team.trim().toLowerCase()));
    const scopes = teamScopes(own.records, state.scopes, settings.handleSuffix).filter((s) => s.kind !== "team" || s.baseline || teams.has(s.name.toLowerCase()));
    return { activity: activityForPack(own.activity, own.records, settings.handleSuffix, state.handleLinks), repoActivity: own.repoActivity, scopes, secret, stories: own.stories, delivery: own.delivery };
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
          <FileButton label="Load files" multiple accept=".json,.ndjson,.jsonl,.csv" icon={FileUp} onFiles={(f) => void onFiles(f)} />
          {/* Your own step first, then the demo, as on every board (decision 142). */}
          {nothingYet && <Button variant="secondary" onClick={onDemo}><PlayCircle aria-hidden="true" />Try the demo</Button>}
        <SavePackDialog empty={!own.records.length} demoOn={demoOn} costsOn={settings.costs} onKeep={() => {
          const secret = secretForFiles();
          download(`team-pack-${name}-${today()}.json`, JSON.stringify(teamPack(own.records, own.metrics, settings, state.handleLinks, own.costs, packExtra(secret)), null, 2), "application/json");
          announce("Team pack to keep downloaded.");
          track("team-pack-downloaded");
        }} onSendOn={() => void (async () => {
          const secret = secretForFiles();
          const pack = await packToSendOn({ records: own.records, metrics: own.metrics, settings, handleLinks: state.handleLinks, costs: own.costs, extra: packExtra(secret) }, secret);
          const { leftOut, ...file } = pack;
          download(`team-pack-to-send-on-${name}-${today()}.json`, JSON.stringify(file, null, 2), "application/json");
          announce(`Team pack to send on downloaded: a code for each person, no names.${leftOut ? ` ${leftOutText(leftOut)}` : ""}`);
          if (leftOut) toast.warning(leftOutText(leftOut));
          track("team-pack-sent-on-downloaded");
        })()} />
        <Button variant="outline" disabled={!own.records.length} onClick={() => void (async () => {
          const secret = secretForFiles();
          const rows = await csvRowsToSendOn(own.records, secret);
          download(`self-assessments-${name}-${today()}.csv`, toCsv(rows), "text/csv");
          const leftOut = own.records.length - rows.length;
          announce(`CSV downloaded: a code for each person, no names or typed answers.${leftOut ? ` ${leftOutText(leftOut)}` : ""}`);
          if (leftOut) toast.warning(leftOutText(leftOut));
          track("csv-exported");
        })()}><Download aria-hidden="true" />Export CSV</Button>
          <div className="ml-auto"><StorageNote /></div>
        </div>
      <p className="text-sm text-muted-foreground">Load any kind of file in the list, one or several at once: the page tells each file by what is inside it, not by its name.</p>
      {demoOn && <p className="text-sm text-muted-foreground" data-testid="demo-export-note">The demo's invented people, usage and costs are left out of the team pack and the CSV export: they hold only what you loaded or typed in. A demo team whose costs you changed counts as yours, with its other numbers.</p>}
      <LiveStatus>{msg ? `${msg} ${seq}` : ""}</LiveStatus>
      {skipNotes.length > 0 && (
        <div role="note" className="rounded-md border border-amber-700 p-3 text-sm">
          <p className="font-medium">Some parts of the last files were left out</p>
          <ul className="mt-1 list-disc pl-5">{skipNotes.map((n) => <li key={n}>{n}</li>)}</ul>
        </div>
      )}


      {/* A side list, like a settings page: one kind of file at a time, so nothing is lost down a long page (decision 227). */}
      <Tabs value={section} onValueChange={(v) => setSection(v as FileSection)} orientation="vertical" className="flex flex-col gap-4 md:grid md:grid-cols-[12rem_minmax(0,1fr)] md:items-start">
        <TabsList aria-label="Kinds of file" variant="line" className="w-full items-stretch rounded-lg border bg-card p-1">
          {SECTIONS.map((x) => (
            <TabsTrigger key={x.id} value={x.id} className="justify-between gap-3 px-3 py-2 after:bg-primary data-[state=active]:font-semibold data-[state=active]:text-foreground">
              <span className="truncate">{x.label}</span>
              {x.count && <span className="text-xs font-normal text-muted-foreground tabular-nums">{x.count}</span>}
            </TabsTrigger>
          ))}
        </TabsList>
        <div className="min-w-0">
        <TabsContent value="all" className="space-y-6">
          <section aria-labelledby="files-h" className="space-y-3">
            <h2 id="files-h" className="font-semibold">All files</h2>
            <p className="text-sm text-muted-foreground">What this page takes, what is loaded, and which boards read it.</p>
            <div className="overflow-x-auto rounded-md border bg-card">
              <Table className="[&_td]:whitespace-normal [&_th]:whitespace-normal">
                <TableCaption className="sr-only">The files this page takes, what is loaded, and what they fill</TableCaption>
                <TableHeader><TableRow><TableHead scope="col">File</TableHead><TableHead scope="col">Loaded</TableHead><TableHead scope="col">Fills</TableHead></TableRow></TableHeader>
                <TableBody>
                  {kinds.map((k) => (
                    <TableRow key={k.file}>
                      <TableHead scope="row" className="font-medium">{k.file}</TableHead>
                      <TableCell className="tabular-nums">{k.loaded || <span className="text-muted-foreground">Not loaded</span>}</TableCell>
                      <TableCell className="text-muted-foreground">{k.fills}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </section>
          <FileHistory files={state.files} onClear={() => { if (commit((cur) => ({ ...cur, files: [] }))) announce("List of loaded files cleared."); }} />

        </TabsContent>
        <TabsContent value="profiles">
      <section aria-labelledby="resp-h" className="space-y-2">
        <h2 id="resp-h" className="font-semibold">Profiles <span className="font-normal text-muted-foreground tabular-nums">({records.length})</span></h2>
        {records.some((r) => r.sharedWith?.visibility === "team") && !teamLevel && <p className="max-w-prose rounded-md border border-red-700 p-2 text-sm">Some people shared their profile expecting team level, but this page shows each person. Switch to team level in Settings, or ask them first.</p>}
        {teamLevel && <p className="max-w-prose text-sm text-muted-foreground">This Circle is set to team level, so single scores and profiles are not shown. Names, handles and work emails are listed so you can manage the files and match usage data.</p>}
        {circle.active && (
          <div className="max-w-prose rounded-md border p-3 text-sm" data-testid="waiting-for">
            <p><span className="font-medium">{circle.shared.length} of {circle.shared.length + circle.waiting.length}</span> direct {circle.shared.length + circle.waiting.length === 1 ? "report" : "reports"} shared.{circle.waiting.length === 0 && " Everyone is in."}</p>
            {circle.waiting.length > 0 && <>
              <p className="mt-1">Waiting for: {circle.waiting.join(", ")}</p>
              <p className="mt-1 text-muted-foreground">Sharing is a choice. Nudge kindly, once, and never chase anyone for it.</p>
            </>}
            {circle.noId.length > 0 && <p className="mt-1 text-muted-foreground">{circle.noId.length} {circle.noId.length === 1 ? "profile has" : "profiles have"} no GitHub handle or work email, so {circle.noId.length === 1 ? "it isn't" : "they aren't"} matched to your list. Someone on "Waiting for" may already have shared.</p>}
          </div>
        )}
        {records.length === 0 ? <EmptyState title="No profiles" description="Load profile files or a team pack above." /> : (<>
          <TableSearch id="resp-search" label="Search profiles" placeholder="Search name, handle, role or team" value={profileRows.query} onChange={profileRows.setQuery} />
          <div className="overflow-x-auto rounded-lg border bg-card">
            {/* Headers and cells wrap, so the table fits a laptop screen without sideways scrolling (DESIGN.md, Layout). */}
            <Table className="[&_td:not(:last-child)]:whitespace-normal [&_th]:whitespace-normal">
              <TableCaption className="sr-only">All profiles</TableCaption>
              <TableHeader><TableRow>
                <TableHead scope="col">Name</TableHead><TableHead scope="col">GitHub handle and work email</TableHead><TableHead scope="col">Role</TableHead><TableHead scope="col">Team</TableHead>
                <TableHead scope="col">Submitted</TableHead><TableHead scope="col">Usage metrics</TableHead><TableHead scope="col">Shared expecting</TableHead><TableHead scope="col"><span className="sr-only">Actions</span></TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {profileRows.shown.rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableHead scope="row" className="font-medium">
                      {r.name || "Anonymous"}
                      {circle.leadIds.has(r.id) && <Badge variant="secondary" className="ml-2">Lead</Badge>}
                      {outsideIds.has(r.id) && <Badge variant="outline" className="ml-2 border-amber-700 text-amber-900 dark:text-amber-200">Not in your Circle</Badge>}
                    </TableHead>
                    <TableCell className="!whitespace-nowrap">{r.handle || "–"}{r.email && <span className="block text-xs text-muted-foreground">{r.email}</span>}</TableCell>
                    <TableCell>{r.role}</TableCell><TableCell>{r.team}</TableCell>
                    <TableCell className="tabular-nums">{new Date(r.submittedAt).toLocaleDateString()}</TableCell>
                    <TableCell>{metricFor(match.metrics, personKey(r)) ? "Matched" : "–"}</TableCell>
                    <TableCell>{!r.sharedWith ? "–" : r.sharedWith.visibility === "team" && !teamLevel
                      ? <span className="font-medium text-red-800 dark:text-red-300">Team level, not each person</span>
                      : r.sharedWith.visibility === "team" ? "Team level" : "Each person"}</TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      {outsideIds.has(r.id) && (cleanHandle(r.handle) || emailKey(r.email)) && hasRoom(settings.members) && (
                        <Button variant="outline" size="sm" aria-label={`Add to Circle: ${cleanHandle(r.handle) || emailKey(r.email)}`} onClick={() => addToCircle({ handle: cleanHandle(r.handle), email: emailKey(r.email) })}>Add to Circle</Button>
                      )}
                      <Button variant="ghost" size="icon" aria-label={`Delete profile ${records.indexOf(r) + 1}, ${r.name || "Anonymous"}`} onClick={async () => {
                        if (!(await confirm({ title: "Delete this profile?", destructive: true, confirmLabel: "Delete" }))) return;
                        if (commit((cur) => ({ ...cur, records: cur.records.filter((c) => c.id !== r.id) }))) announce(`Deleted profile. ${records.length - 1} left.`);
                      }}><Trash2 aria-hidden="true" /></Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <TablePager id="resp-pages" shown={profileRows.shown} all={profileRows.all} size={profileRows.size} query={profileRows.query} what="profiles" onPage={profileRows.setPage} onSize={profileRows.setSize} />
        </>)}
      </section>

        </TabsContent>
        <TabsContent value="usage" className="space-y-6">
      <section aria-labelledby="met-h" className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="met-h" className="font-semibold">Usage metrics <span className="font-normal text-muted-foreground tabular-nums">({metrics.length} users)</span></h2>
          {metrics.length > 0 && (
            <Button variant="outline" size="sm" onClick={async () => {
              if (!(await confirm({ title: "Remove all usage metrics from this board?", destructive: true, confirmLabel: "Remove" }))) return;
              if (commit((cur) => ({ ...cur, metrics: [], activity: [], repoActivity: [] }))) announce("Usage metrics removed.");
            }}><Trash2 aria-hidden="true" />Remove usage metrics</Button>
          )}
        </div>
        {metrics.length === 0 ? <p className="text-sm text-muted-foreground">None loaded.</p> : (<>
          <TableSearch id="met-search" label="Search usage metrics" placeholder="Search GitHub handle" value={metricRows.query} onChange={metricRows.setQuery} />
          <div className="overflow-x-auto rounded-lg border bg-card">
            <Table>
              <TableCaption className="sr-only">Usage metrics per GitHub user</TableCaption>
              {/* Headings wrap to two lines so all nine columns fit beside the side list without scrolling sideways; centred, so a two-line heading sits over its number (Mohamed, 13 Dec). */}
              <TableHeader><TableRow>
                <TableHead scope="col" className="align-bottom">GitHub handle</TableHead><TableHead scope="col" className="whitespace-normal text-center align-bottom">Active days</TableHead>
                <TableHead scope="col" className="whitespace-normal text-center align-bottom">Interactions</TableHead><TableHead scope="col" className="whitespace-normal text-center align-bottom">Code generations</TableHead>
                <TableHead scope="col" className="whitespace-normal text-center align-bottom">Acceptances</TableHead><TableHead scope="col" className="whitespace-normal text-center align-bottom">AI credits</TableHead><TableHead scope="col" className="whitespace-normal text-center align-bottom">Lines added</TableHead><TableHead scope="col" className="whitespace-normal text-center align-bottom">Agent edits</TableHead><TableHead scope="col" className="text-center align-bottom">Chat</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {metricRows.shown.rows.map((m) => (
                  <TableRow key={m.login}>
                    <TableHead scope="row" className="font-medium">{m.login}</TableHead>
                    <TableCell className="text-center tabular-nums">{m.activeDays} / {m.days}</TableCell>
                    <TableCell className="text-center tabular-nums">{m.interactions ?? <NotInFile />}</TableCell>
                    <TableCell className="text-center tabular-nums">{m.generations ?? <NotInFile />}</TableCell>
                    <TableCell className="text-center tabular-nums">{m.acceptances ?? <NotInFile />}</TableCell>
                    <TableCell className="text-center tabular-nums">{m.credits ?? <NotInFile />}</TableCell>
                    <TableCell className="text-center tabular-nums">{m.locAdded ?? <NotInFile />}</TableCell>
                    <TableCell className="text-center">{m.usedAgent ? "Yes" : "No"}</TableCell><TableCell className="text-center">{m.usedChat ? "Yes" : "No"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="px-4 pb-3">
              <HowCalculated>
                <ul className="space-y-1.5"><li>{DEF.activeDays}</li><li>{DEF.credits}</li><li>{DEF.linesAdded}</li><li>{DEF.usageMissing}</li><li>{DEF.usageCoverage}</li></ul>
              </HowCalculated>
            </div>
          </div>
          <TablePager id="met-pages" shown={metricRows.shown} all={metricRows.all} size={metricRows.size} query={metricRows.query} what="users" onPage={metricRows.setPage} onSize={metricRows.setSize} />
        </>)}
      </section>
      {metrics.length > 0 && (
        <section aria-labelledby="match-h" className="space-y-3 rounded-lg border bg-card p-4">
          <h2 id="match-h" className="font-semibold">Match usage data to profiles</h2>
          <p className="max-w-prose text-sm text-muted-foreground">Usage rows and profiles are matched on the GitHub handle, ignoring capitals and a leading @. Pair the rest by hand. Pairs are kept in the team pack.</p>
          <div className="grid max-w-md gap-1.5">
            <Label htmlFor="handle-suffix">Handle ending to remove</Label>
            <Input id="handle-suffix" value={suffix} maxLength={30} placeholder="_acme" aria-invalid={!suffixOk} aria-describedby="handle-suffix-hint"
              onChange={(e) => setSuffix(e.target.value)} onBlur={saveSuffix} onKeyDown={(e) => { if (e.key === "Enter") saveSuffix(); }} />
            <p id="handle-suffix-hint" className={suffixOk ? "text-xs text-muted-foreground" : "text-xs text-red-800 dark:text-red-300"}>
              {suffixOk ? "For Enterprise Managed Users, whose usage login ends in something like _acme. Leave empty if handles match as they are." : "Letters, numbers, - and _ only, up to 30."}
            </p>
          </div>
          <h3 id="unmatched-h" className="text-sm font-medium">Unmatched usage rows <span className="font-normal text-muted-foreground tabular-nums">({match.unmatchedLogins.length})</span></h3>
          {match.unmatchedLogins.length === 0 ? <p className="text-sm text-muted-foreground">Every usage row matches a profile.</p> : (
            <ul aria-labelledby="unmatched-h" className="divide-y rounded-md border">
              {[...match.unmatchedLogins].sort((a, b) => a.login.localeCompare(b.login)).map((m) => (
                <li key={m.login} className="flex flex-wrap items-center justify-between gap-3 p-2">
                  <span className="font-mono text-sm">{m.login}</span>
                  <Select value="" onValueChange={(h) => pair(m.login, h)} disabled={pairable.length === 0}>
                    <SelectTrigger size="sm" className="min-w-56" aria-label={`Pair ${m.login} with a profile`}><SelectValue placeholder={pairable.length ? "Pair with a profile…" : "No profile left to pair"} /></SelectTrigger>
                    <SelectContent>
                      {pairable.map((r) => <SelectItem key={r.id} value={r.handle!}>{r.handle} · {r.team}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </li>
              ))}
            </ul>
          )}
          {state.handleLinks.length > 0 && (
            <>
              <h3 id="pairs-h" className="text-sm font-medium">Paired by hand</h3>
              <ul aria-labelledby="pairs-h" className="divide-y rounded-md border">
                {state.handleLinks.map((l) => (
                  <li key={l.login} className="flex flex-wrap items-center justify-between gap-3 p-2 text-sm">
                    <span><span className="font-mono">{l.login}</span> → <span className="font-mono">{l.handle}</span></span>
                    <Button variant="ghost" size="sm" onClick={() => pair(l.login, "")}><Link2Off aria-hidden="true" />Remove pair<span className="sr-only"> for {l.login}</span></Button>
                  </li>
                ))}
              </ul>
            </>
          )}
          {match.duplicates.length > 0 && (
            <p className="text-sm">More than one usage login matches {match.duplicates.join(", ")}. Only the first is used: check the handle ending setting or the pairs above.</p>
          )}
          {match.unmatchedProfiles.length > 0 && (
            <p className="text-sm text-muted-foreground">{match.unmatchedProfiles.length} profile{match.unmatchedProfiles.length === 1 ? " has" : "s have"} no usage row{match.unmatchedProfiles.some((r) => !r.handle) ? ", including some with no GitHub handle" : ""}.</p>
          )}
        </section>
      )}

        </TabsContent>
        <TabsContent value="fluency">
          <section aria-labelledby="fluency-h" className="space-y-2">
            <h2 id="fluency-h" className="font-semibold">AI Fluency</h2>
            <p className="max-w-prose text-sm">{fluencyCount ? `${fluencyCount === 1 ? "One file" : `${fluencyCount} files`} on your own page.` : "None loaded."}</p>
            <p className="max-w-prose text-sm text-muted-foreground">An AI Fluency file is about one person, so it never joins the team's numbers. Load it here or on <Link to="/me" className="underline underline-offset-4 hover:text-foreground">Where am I with AI?</Link>, where you see it and can remove it.</p>
          </section>
        </TabsContent>
        <TabsContent value="delivery">
      <section aria-labelledby="delivery-h" className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="delivery-h" className="font-semibold">Delivery data</h2>
          {state.delivery.length > 0 && (
            <Button variant="outline" size="sm" onClick={async () => {
              if (!(await confirm({ title: "Remove all delivery data from this board?", destructive: true, confirmLabel: "Remove" }))) return;
              if (commit((cur) => ({ ...cur, delivery: [] }))) announce("Delivery data removed.");
            }}><Trash2 aria-hidden="true" />Remove delivery data</Button>
          )}
        </div>
        <p className="text-sm text-muted-foreground" data-testid="delivery-loaded">
          {state.delivery.length ? `Loaded: ${describeDelivery(state.delivery)}. ` : "None loaded. "}
          The delivery file holds merged PRs, PR size, time to first review, merged PRs without review and production deployments per team and week, with no names. It fills "Time to first review, with PR size" on the team board, and on the project board when it has one row per repository.
        </p>
      </section>

        </TabsContent>
        <TabsContent value="repos">
          <section aria-labelledby="repos-h" className="space-y-2">
            <h2 id="repos-h" className="font-semibold">Repository report</h2>
            <p className="max-w-prose text-sm">{repoCount ? `Loaded: pull requests for ${repoCount} ${repoCount === 1 ? "repository" : "repositories"}.` : "None loaded."}</p>
            <p className="max-w-prose text-sm text-muted-foreground">GitHub's repository report (NDJSON) counts merged pull requests per repository. It fills <Link to="/project" className="underline underline-offset-4 hover:text-foreground">How is AI helping my project?</Link>, where you pick the repositories of each project.</p>
          </section>
        </TabsContent>
        <TabsContent value="split">{split}</TabsContent>
        </div>
      </Tabs>
    </div>
  );
}

/** A field the usage export does not have: shown as a dash, never as 0. */
function NotInFile() {
  return <><span aria-hidden="true">–</span><span className="sr-only">Not in the file</span></>;
}
