import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FileUp, Pencil, PlayCircle, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { boardById } from "@/data/boards";
import { addDemo, hasDemo, nothingLoaded, removeDemo } from "@/data/demo";
import { addFileEntries, describeAdded, fileEntry } from "@/data/file-history";
import { groupFloor } from "@/data/floors";
import { PHASE_MEANING, PHASE_NAMES, PHASES } from "@/data/phases";
import {
  MAX_ROSTER, MIN_MERGED_PRS, parseRepos, projectBoard, projectCreditPrice, projectScopeId, projects, removeProject, rosterEntries, rosterText, saveProject, type ProjectBoard, type Shown,
} from "@/data/project";
import { deliveryAdapter, describeDelivery, isDeliveryCsv, mergeDelivery, projectReviewAndSize, type ReviewAndSize } from "@/data/delivery";
import { readUsageFile } from "@/data/read-usage";
import { describeSkipped, skippedCount } from "@/data/schemas";
import { MAX_USAGE_MB, tooBig } from "@/data/usage";
import { withRepoDays, withUsageFile } from "@/data/with-usage";
import { BoardHeader, BoardLinks, SettingsLink } from "@/features/board-frame";
import { DELIVERY_TITLE, DeliveryReview } from "@/features/delivery-tile";
import { useHub } from "@/features/hub-context";
import { useConfirm } from "@/hooks/use-confirm";
import type { Scope } from "@/data/scope";
import { ConfidenceBadge, FileButton, HowCalculated } from "@/features/shared";
import { Tile } from "@/features/board-tile";
import { parseCsv } from "@/lib/csv";
import { countPage, track } from "@/lib/stats";

// The project lead's board (step B4, spec "Scope" and "Boards": "How is AI helping my project?").
// A project is its repositories plus a roster the lead types (ADR-0039, ADR-0054). Only totals for the project show,
// never one person, and nothing shows while the roster is under the Circle's "Hide teams with fewer than N people".

const USAGE_FILE = "the GitHub Copilot usage export (NDJSON)";
const REPO_FILE = "the GitHub Copilot repository report (NDJSON, the \"repos-1-day\" report)";
const DELIVERY_FILE = "the delivery file (CSV, one row per repository and week)";
const DIAGNOSTIC = "Diagnostic signal, not a performance measure.";

function day(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const num = (x: number) => x.toLocaleString("en-GB", { maximumFractionDigits: 1 });

/** Why a number doesn't show. A count under N never prints the count itself (AT-02). */
function Missing({ s, file, floor }: { s: Exclude<Shown<unknown>, { ok: true }>; file: string; floor: number }) {
  if (s.reason === "no-data") return <p className="text-sm"><span className="font-medium">No data loaded for this yet.</span> {`It comes from ${file}. Load it under "Files for this project" below.`}</p>;
  if (s.reason === "too-few-prs") return <p className="text-sm"><span className="font-medium">Not enough pull requests.</span> {`Fewer than ${MIN_MERGED_PRS} merged in the 28 days, so one pull request would move it a lot.`}</p>;
  return <p className="text-sm"><span className="font-medium">Not enough people.</span> {`Fewer than ${floor} people on the roster used Copilot in the 28 days. Numbers show from ${floor} (the Circle's "Hide teams with fewer than ${floor} people").`} Change in <SettingsLink />.</p>;
}

/** `words`: what more and less mean, when "up" would read as good for something worse, like a longer wait (Q2, F8). */
function change(now: number, base: number | null | undefined, fmt: (x: number) => string, words = ["Up from", "Down from"]): string {
  if (base === null || base === undefined) return "";
  const d = now - base;
  return d === 0 ? ` Same as at the start (${fmt(base)}).` : ` ${d > 0 ? words[0] : words[1]} ${fmt(base)} at the start.`;
}

/** OUT-01 from the delivery file, for a project whose code GitHub's repository report doesn't cover (Azure Repos). */
function DeliveryHero({ b, costsOn }: { b: ProjectBoard; costsOn: boolean }) {
  const o = b.fromDelivery!;
  const s = o.perPerson;
  return (
    <Tile id="throughput" hero title="Merged pull requests per person a week" kpis={["OUT-01"]} label="Measured"
      intro={`Pull requests merged in the project's repositories, per person on the roster who used Copilot, per week, ${day(o.from)} to ${day(o.to)}. From ${DELIVERY_FILE} and ${USAGE_FILE}.`}>
      {s.ok ? (
        <div className="space-y-1">
          <p className="text-2xl font-semibold tracking-tight" data-testid="throughput">{num(s.value)} <span className="text-base font-normal">merged pull requests per person a week</span></p>
          <p className="text-sm">
            {`${o.prs ?? 0} merged in the 4 weeks, ${people(o.active)} on the roster used Copilot.`}
            {o.start && o.start.perPerson !== null && change(s.value, o.start.perPerson, (x) => `${num(x)} a week`)}
            <ConfidenceBadge n={o.active} />
          </p>
          <p className="text-sm text-muted-foreground">
            {o.start ? `Starting point: ${day(o.start.from)} to ${day(o.start.to)}, the first 4 weeks in ${DELIVERY_FILE}.${o.start.perPerson === null ? " Not enough pull requests or people then to compare." : ""}`
              : "No starting point yet: load 8 weeks or more and the first 4 weeks become the starting point."}
          </p>
        </div>
      ) : <Missing s={s} file={`${DELIVERY_FILE} and ${USAGE_FILE}`} floor={b.floor} />}
      {!costsOn && <p className="text-sm">Credits of people working here show when Costs per team is on in Settings.</p>}
      <HowCalculated>
        <li>{`Merged pull requests in the rows of ${DELIVERY_FILE} that name one of the project's repositories. Team totals without a repository can't be split, so they don't count.`}</li>
        <li>Divided by the people on the roster who used Copilot on at least one day in the same 4 weeks, then by 4.</li>
        <li>More pull requests is not better on its own: read it next to the time to first review and PR size.</li>
      </HowCalculated>
    </Tile>
  );
}

function Hero({ b, costsOn }: { b: ProjectBoard; costsOn: boolean }) {
  if (b.fromDelivery) return <DeliveryHero b={b} costsOn={costsOn} />;
  const now = b.now!;
  const base = b.baseline;
  const same = !!base && base.end === now.end;
  const s = now.prsPerPerson;
  return (
    <Tile id="throughput" hero title="Merged pull requests per person a week" kpis={["OUT-01"]} label="Measured"
      intro={`Pull requests merged in the project's repositories, per person on the roster who used Copilot, per week, ${day(now.start)} to ${day(now.end)}. From ${REPO_FILE} and ${USAGE_FILE}.`}>
      {s.ok ? (
        <div className="space-y-1">
          <p className="text-2xl font-semibold tracking-tight" data-testid="throughput">{num(s.value)} <span className="text-base font-normal">merged pull requests per person a week</span></p>
          <p className="text-sm">
            {`${now.merged ?? 0} merged in the 28 days, ${people(now.active)} on the roster used Copilot.`}
            {!same && change(s.value, base?.values.prs_per_person, (x) => `${num(x)} a week`)}
            <ConfidenceBadge n={now.active} />
          </p>
          <p className="text-sm text-muted-foreground">
            {!base ? "No starting point yet: it is set from the project's first 28 days of loaded reports once enough people on the roster used Copilot then."
              : same ? `Starting point: these same 28 days. Load later reports to see the change.` : `Starting point: ${day(base.start)} to ${day(base.end)}, the project's first 28 days loaded.`}
          </p>
        </div>
      ) : <Missing s={s} file={`${REPO_FILE} and ${USAGE_FILE}`} floor={b.floor} />}
      <p className="text-sm">
        Time to first review and PR size also come from {DELIVERY_FILE}, which covers Azure Repos too.{!costsOn && " Credits of people working here show when Costs per team is on in Settings."}
      </p>
      <HowCalculated>
        <li>All merged pull requests in the project's repositories count, not only those written with AI.</li>
        <li>Divided by the people on the roster who used Copilot on at least one day in the 28 days, then by 4 weeks.</li>
        <li>More pull requests is not better on its own: read it next to the share an agent wrote and the time to first review.</li>
      </HowCalculated>
    </Tile>
  );
}

function AgentShareTile({ b }: { b: ProjectBoard }) {
  const s = b.now!.agentShare;
  return (
    <Tile id="agent-share" title="Pull requests an agent wrote" kpis={["OUT-02"]} label="Solid"
      intro={`Of the pull requests merged in the 28 days, the share Copilot's cloud agent opened. From ${REPO_FILE}.`}>
      {s.ok ? (
        <>
          <p className="text-2xl font-semibold tracking-tight" data-testid="agent-share">{pct(s.value)} <span className="text-base font-normal">of merged pull requests</span></p>
          {b.baseline && b.baseline.end !== b.now!.end && <p className="text-sm">{change(s.value, b.baseline.values.agent_share, pct).trim()}</p>}
        </>
      ) : <Missing s={s} file={REPO_FILE} floor={b.floor} />}
      <HowCalculated>
        <li>GitHub's count of merged pull requests created by Copilot, divided by all merged pull requests, on days that give both.</li>
        <li>Needs {MIN_MERGED_PRS} merged pull requests in the 28 days.</li>
      </HowCalculated>
    </Tile>
  );
}

function ReviewTile({ b }: { b: ProjectBoard }) {
  const s = b.now!.firstReview;
  return (
    <Tile id="first-review" title="Time to first review" kpis={["OUT-03"]} label="Measured"
      intro={`How long a pull request waits from "ready for review" to its first review by a person. Whether review is becoming the bottleneck. From ${REPO_FILE}.`}>
      {s.ok ? (
        <>
          <p className="text-2xl font-semibold tracking-tight" data-testid="first-review">{num(s.value.median)} hours <span className="text-base font-normal">typical wait</span></p>
          <p className="text-sm">{s.value.p90 === null ? "" : `On slow days, 1 in 10 waited ${num(s.value.p90)} hours or more.`}{b.baseline?.end !== b.now!.end && change(s.value.median, b.baseline?.values.first_review_h, (x) => `${num(x)} hours`, ["The typical wait is longer than", "The typical wait is shorter than"])}</p>
        </>
      ) : <Missing s={s} file={REPO_FILE} floor={b.floor} />}
      <HowCalculated>
        <li>The median of GitHub's daily medians (and of its daily 90th percentiles), for pull requests opened and reviewed by people.</li>
        <li>Needs {MIN_MERGED_PRS} reviewed pull requests in the 28 days.</li>
      </HowCalculated>
    </Tile>
  );
}

/** OUT-03 with OUT-04 from the delivery file's rows for the project's repositories, worded as on the team board. */
function DeliveryTile({ r, wide }: { r: ReviewAndSize | null; wide?: boolean }) {
  return (
    <Tile id="delivery" wide={wide} title={DELIVERY_TITLE} kpis={["OUT-03", "OUT-04"]} label={r?.review ? "Measured" : "Solid"}
      intro={`Whether review is becoming the bottleneck, next to how big pull requests are. From ${DELIVERY_FILE}: merged pull requests, lines changed and the hours until someone other than the author first reviews, for this project's repositories.`}>
      <DeliveryReview r={r} who="project" byRepo load={'Load it under "Files for this project" below.'} />
    </Tile>
  );
}

function PhasesTile({ b }: { b: ProjectBoard }) {
  const s = b.phases;
  return (
    <Tile id="phases" title="Phases: how much work people hand to AI" kpis={["DEP-01"]} label="Solid"
      intro={`People on the roster, from 0 Not engaged to 4 Orchestrate, in the 28 days. Counts only, never who. From ${USAGE_FILE}. ${DIAGNOSTIC}`}>
      {s.ok ? (
        <>
          <p className="text-2xl font-semibold tracking-tight" data-testid="project-median">{s.value.median === null ? "No phase" : `Median phase: ${PHASE_NAMES[s.value.median]}`}</p>
          <Table className="table-fixed">
            <caption className="sr-only">People on the roster in each phase</caption>
            <TableHeader><TableRow><TableHead scope="col" className="w-3/4">Phase</TableHead><TableHead scope="col" className="text-right">People</TableHead></TableRow></TableHeader>
            <TableBody>
              {PHASES.map((p) => (
                <TableRow key={p}>
                  <TableCell className="whitespace-normal"><span className="font-medium">{p} {PHASE_NAMES[p]}</span><span className="block text-xs text-muted-foreground">{PHASE_MEANING[p]}</span></TableCell>
                  <TableCell className="text-right tabular-nums">{s.value.counts[p]}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <ConfidenceBadge n={s.value.people} />
        </>
      ) : <Missing s={s} file={USAGE_FILE} floor={b.floor} />}
    </Tile>
  );
}

function CreditsTile({ b, price, currency }: { b: ProjectBoard; price: number | null; currency: string }) {
  const s = b.credits;
  const cost = (n: number) => `${n >= 100 ? Math.round(n).toLocaleString("en-GB") : n.toLocaleString("en-GB", { maximumFractionDigits: 2 })}${currency ? ` ${currency}` : ""}`;
  const unit = `${price === null ? "" : price.toLocaleString("en-GB", { maximumFractionDigits: 4 })}${currency ? ` ${currency}` : ""}`;
  return (
    <Tile id="credits" title="Credits of people working here" kpis={["INV-05"]} label="Estimated"
      intro={`AI credits the people on the roster used in the 28 days, in any repository: GitHub counts credits per person, not per repository. Context for the numbers above, not what this project spent. From ${USAGE_FILE}.`}>
      {s.ok ? (
        <>
          {s.value.low === null || s.value.high === null || s.value.shared === null ? (
            <>
              <p className="text-2xl font-semibold tracking-tight" data-testid="credits">About {num(s.value.expected)} <span className="text-base font-normal">AI credits</span></p>
              <p className="text-sm">{`Some people on this roster are also on another project. The low and high ends show when at least ${b.floor} people are on other projects and at least ${b.floor} are not, so no one's credits can be worked out from the difference.`}</p>
            </>
          ) : (
            <>
              <p className="text-2xl font-semibold tracking-tight" data-testid="credits">{s.value.low === s.value.high ? <>{num(s.value.low)} <span className="text-base font-normal">AI credits</span></> : <>{num(s.value.low)} to {num(s.value.high)} <span className="text-base font-normal">AI credits, about {num(s.value.expected)}</span></>}</p>
              <p className="text-sm">{s.value.shared ? `${people(s.value.shared)} on this roster ${s.value.shared === 1 ? "is" : "are"} also on another project.` : "No one on this roster is on another project here, so the range is one number."}</p>
            </>
          )}
        </>
      ) : <Missing s={s} file={USAGE_FILE} floor={b.floor} />}
      {s.ok && (price === null
        ? <p className="text-sm text-muted-foreground" data-testid="credits-money">To see this in money, type one price per AI credit for the teams on Investment, under "Costs per team, this month".</p>
        : <p className="text-sm" data-testid="credits-money">{s.value.low === null || s.value.high === null || s.value.shared === null
          ? `About ${cost(s.value.expected * price)} in money, at ${unit} a credit.`
          : s.value.low === s.value.high ? `${cost(s.value.low * price)} in money, at ${unit} a credit.`
            : `${cost(s.value.low * price)} to ${cost(s.value.high * price)} in money, about ${cost(s.value.expected * price)}, at ${unit} a credit.`}</p>)}
      <HowCalculated>
        <li>Money: AI credits × the price per AI credit typed on Investment. It shows when every team with a price typed the same one, since a project's people can come from several teams.</li>
        <li>Low: credits of people on no other project. High: credits of everyone on the roster. About: each person's credits divided by the number of projects they are on.</li>
        <li>Splitting a person's credits equally between their projects is our choice, not a measured fact.</li>
        <li>AI credits are GitHub's usage units, not an invoice amount.</li>
      </HowCalculated>
    </Tile>
  );
}

interface Draft { id?: string; name: string; repos: string; roster: string }

function ProjectForm({ draft, onSave, onCancel, onRemove, floor }: { draft: Draft; onSave: (d: Draft) => void; onCancel?: () => void; onRemove?: () => void; floor: number }) {
  const [d, setD] = useState(draft);
  const repos = parseRepos(d.repos);
  const roster = rosterEntries(d.roster);
  const ok = d.name.trim().length > 0 && roster.length > 0 && !repos.rejected.length;
  return (
    <section aria-labelledby="project-form-h" className="space-y-4 rounded-lg border bg-card p-4" data-testid="project-form">
      <div className="space-y-1">
        <h2 id="project-form-h" className="text-base font-semibold tracking-tight">{draft.id ? "Edit the project" : "Set up a project"}</h2>
        <p className="text-sm text-muted-foreground">A project is its repositories and the people working on it. Copilot's files don't say who worked in which repository, so you list the people. It stays in this tab, and goes in the team pack when you save one, with the roster as typed: keep that pack inside your Circle.</p>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="project-name">Project name</Label>
        <Input id="project-name" value={d.name} maxLength={80} onChange={(e) => setD({ ...d, name: e.target.value })} />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="project-repos">Repositories</Label>
        <Textarea id="project-repos" rows={3} value={d.repos} placeholder={"owner/repository\norganisation/project/repository"} aria-describedby="project-repos-help" onChange={(e) => setD({ ...d, repos: e.target.value })} />
        <p id="project-repos-help" className="text-sm text-muted-foreground">One per line: owner/name or the GitHub address, or organisation/project/repository or the Azure DevOps address. Pull request numbers come from these.{repos.rejected.length ? ` Not a repository: ${repos.rejected.join(", ")}.` : ""}</p>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="project-roster">People on the project</Label>
        <Textarea id="project-roster" rows={5} value={d.roster} aria-describedby="project-roster-help" onChange={(e) => setD({ ...d, roster: e.target.value })} />
        <p id="project-roster-help" className="text-sm text-muted-foreground">
          One person per line: GitHub handle, work email, or both. Up to {MAX_ROSTER}. {`${people(roster.length)} so far; numbers show from ${floor}.`} The board shows totals for the project only, never one person.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button disabled={!ok} onClick={() => onSave(d)}>Save project</Button>
        {onCancel && <Button variant="outline" onClick={onCancel}>Cancel</Button>}
        {onRemove && <Button variant="ghost" onClick={onRemove}><Trash2 aria-hidden="true" />Remove project</Button>}
      </div>
    </section>
  );
}

/** `/project`: whether AI helps this project deliver, against its own start (ADR-0038, ADR-0039, ADR-0044). */
export function ProjectBoardPage() {
  const b = boardById("project");
  const { state, commit } = useHub();
  const confirm = useConfirm();
  useEffect(() => { countPage("project"); }, []);
  const list = projects(state.scopes);
  const demo = hasDemo(state);
  const blank = nothingLoaded(state) && state.activity.length === 0 && state.repoActivity.length === 0 && state.delivery.length === 0 && list.length === 0;
  const floor = groupFloor(state.settings, state.records);
  const [picked, setPicked] = useState<string | undefined>();
  const [editing, setEditing] = useState<Draft | null>(null);
  const scope = list.find((s) => s.id === picked) ?? list[0];
  const { scopes, activity, repoActivity, records, handleLinks } = state;
  const suffix = state.settings.handleSuffix;
  // One time for this visit, so a new starting point is the same on every render until it is kept.
  const [opened] = useState(() => new Date());
  const board = scope ? projectBoard({ scope, scopes, activity, repoActivity, records, handleSuffix: suffix, handleLinks, floor, now: opened, delivery: state.delivery }) : null;
  // The delivery file's rows for this project's repositories (decision 194); they show under the same rule as the rest.
  const review = scope ? projectReviewAndSize(state.delivery, scope.repos) : null;
  const inDelivery = scope ? new Set(state.delivery.flatMap((r) => (r.repo_key && scope.repos.includes(r.repo_key.toLowerCase()) ? [r.repo_key.toLowerCase()] : []))).size : 0;

  // The project's starting point is kept in its scope the first time there is enough data, and travels in the team pack.
  const newBaseline = board?.newBaseline;
  const scopeId = scope?.id;
  useEffect(() => {
    if (!scopeId || !newBaseline) return;
    commit((cur) => ({ ...cur, scopes: cur.scopes.map((s) => (s.id === scopeId && !s.baseline ? { ...s, baseline: newBaseline } : s)) }));
  }, [scopeId, newBaseline, commit]);

  const tryDemo = () => { commit(addDemo); track("demo-opened"); };
  const save = (d: Draft) => {
    const repos = parseRepos(d.repos).repos;
    commit((cur) => ({ ...cur, scopes: saveProject(cur.scopes, { id: d.id, name: d.name, repos, members: rosterEntries(d.roster) }) }));
    setPicked(d.id ?? projectScopeId(d.name));
    setEditing(null);
    track("project-saved");
    toast.success(`Saved ${d.name.trim()}.`);
  };
  const loadFiles = async (files: File[]) => {
    for (const file of files) {
      if (tooBig(file, MAX_USAGE_MB)) { toast.error(`${file.name} is larger than ${MAX_USAGE_MB} MB.`); continue; }
      try {
        if (file.name.toLowerCase().endsWith(".csv")) {
          const rows = parseCsv(await file.text());
          const got = isDeliveryCsv(rows) ? deliveryAdapter.read(rows).delivery ?? [] : [];
          if (!got.length) { toast.error(`${file.name} is not a delivery file with rows. Pick ${DELIVERY_FILE}.`); continue; }
          commit((cur) => ({ ...cur, delivery: mergeDelivery(cur.delivery, got), files: addFileEntries(cur.files, [fileEntry(file, "loaded", describeAdded({ delivery: describeDelivery(got) }))]) }));
          track("delivery-file-loaded");
          toast.success(`Loaded ${describeDelivery(got)} from ${file.name}.`);
          if (!got.some((r) => r.repo_key)) toast.warning(`${file.name} has one row per team, not per repository, so it can't show for a project. Make it with one row per repository.`);
          continue;
        }
        const res = await readUsageFile(file);
        if (!res.rows && !res.repos.length) { toast.error(`${file.name} has no user or repository rows. Pick ${USAGE_FILE} or ${REPO_FILE}.`); continue; }
        const metrics = res.metrics.map((m) => ({ ...m, file: file.name }));
        const repos = new Set(res.repos.map((d) => d.repo_key)).size;
        commit((cur) => withRepoDays(withUsageFile(cur, metrics, res.activity, fileEntry(file, "loaded", describeAdded({ users: res.metrics.length, repos }))).next, res.repos));
        track("usage-export-loaded");
        toast.success(`Loaded ${describeAdded({ users: res.metrics.length, repos })} from ${file.name}.`);
        if (skippedCount(res.skipped)) toast.warning(`${file.name}: ${describeSkipped(res.skipped, "line")}`);
      } catch {
        toast.error(`${file.name} could not be read. Pick ${USAGE_FILE} or ${REPO_FILE}.`);
      }
    }
  };
  const draftOf = (s?: Scope): Draft => (s ? { id: s.id, name: s.name, repos: s.repos.join("\n"), roster: rosterText(s.members) } : { name: "", repos: "", roster: "" });
  const notLoaded = scope ? scope.repos.filter((r) => !board?.reposLoaded.includes(r)) : [];

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <BoardHeader b={b} />

      {demo && (
        <section aria-label="Demo" className="flex flex-wrap items-center gap-3 rounded-md border border-primary/50 bg-accent/60 px-4 py-3 text-sm">
          <PlayCircle className="size-4 shrink-0 text-primary" aria-hidden="true" />
          <p className="flex-1"><span className="font-medium">Demo.</span> These projects, repositories and people are invented. Anything you add yourself stays when you leave the demo.</p>
          <Button variant="ghost" size="sm" onClick={() => commit(removeDemo)}>Leave the demo</Button>
        </section>
      )}

      {blank && !editing ? (
        <section aria-labelledby="project-empty-h" className="space-y-3 rounded-lg border bg-muted/40 p-5">
          <h2 id="project-empty-h" className="text-lg font-semibold tracking-tight">No project yet</h2>
          <p className="text-sm">Set up your project: its repositories and the people working on it. Then load {REPO_FILE} for pull requests, and {USAGE_FILE} for phases and credits. Everything stays in this browser tab.</p>
          <div className="flex flex-wrap items-center gap-3">
            {/* Same order on every board: your own first step, then the demo (decision 142). */}
            <Button onClick={() => setEditing(draftOf())}><Plus aria-hidden="true" />Set up a project</Button>
            <Button variant="secondary" onClick={tryDemo}><PlayCircle aria-hidden="true" />Try the demo</Button>
          </div>
          <p className="text-sm text-muted-foreground">The demo shows two invented projects, so you can picture this board.</p>
        </section>
      ) : editing || !scope ? (
        <ProjectForm key={editing?.id ?? "new"} draft={editing ?? draftOf()} floor={floor} onSave={save}
          onCancel={editing && (list.length || !blank) ? () => setEditing(null) : undefined}
          onRemove={editing?.id ? async () => {
            const id = editing.id!;
            if (!(await confirm({ title: `Remove the project "${editing.name.trim()}"?`, description: "Its repositories, roster and starting point go from this tab. Loaded files stay.", destructive: true, confirmLabel: "Remove" }))) return;
            commit((cur) => ({ ...cur, scopes: removeProject(cur.scopes, id) })); setEditing(null); setPicked(undefined);
          } : undefined} />
      ) : (
        <>
          <div className="flex flex-wrap items-end gap-3">
            {list.length > 1 && (
              <div className="grid gap-1">
                <Label htmlFor="project-pick" className="text-xs text-muted-foreground">Project</Label>
                <Select value={scope.id} onValueChange={setPicked}>
                  <SelectTrigger id="project-pick" size="sm" className="min-w-56" aria-label="Project"><SelectValue /></SelectTrigger>
                  <SelectContent>{list.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            )}
            <p className="text-sm text-muted-foreground">
              {list.length === 1 && <span className="font-medium text-foreground">{scope.name} · </span>}
              {`${people(scope.members.length)} on the roster · ${scope.repos.length} ${scope.repos.length === 1 ? "repository" : "repositories"}`}
            </p>
            <Button variant="outline" size="sm" onClick={() => setEditing(draftOf(scope))}><Pencil aria-hidden="true" />Edit project</Button>
            <Button variant="ghost" size="sm" onClick={() => setEditing(draftOf())}><Plus aria-hidden="true" />New project</Button>
          </div>

          {!board!.ok ? (
            <section aria-labelledby="project-few-h" className="space-y-3 rounded-lg border bg-muted/40 p-5" data-testid="project-too-few">
              <h2 id="project-few-h" className="text-lg font-semibold tracking-tight">This project needs {board!.floor} people</h2>
              <p className="text-sm">{`${people(board!.roster)} on the roster. Numbers show from ${board!.floor} people (the Circle's "Hide teams with fewer than ${board!.floor} people"), so no one can be picked out. Add the people working on it, or change the number in Settings.`}</p>
              <div className="flex flex-wrap gap-3">
                <Button onClick={() => setEditing(draftOf(scope))}><Pencil aria-hidden="true" />Edit project</Button>
                <Button variant="outline" asChild><Link to="/explore" state={{ tab: "settings" }}>Settings</Link></Button>
              </div>
            </section>
          ) : !board!.now && !review ? (
            <section aria-labelledby="project-nodata-h" className="space-y-2 rounded-lg border bg-muted/40 p-5">
              <h2 id="project-nodata-h" className="text-lg font-semibold tracking-tight">Load this project's files</h2>
              <p className="text-sm">Pull requests come from {REPO_FILE}, or from {DELIVERY_FILE} if your code is in Azure Repos; phases and credits from {USAGE_FILE}. Load them under "Files for this project" below.</p>
            </section>
          ) : (
            <>
              {board!.now && <Hero b={board!} costsOn={state.settings.costs} />}
              <div className="grid gap-4 md:grid-cols-2">
                {/* An agent's share comes only from GitHub's report: with code in Azure Repos it can't fill, so it isn't drawn. */}
                {board!.now && !board!.fromDelivery && <AgentShareTile b={board!} />}
                {/* One review tile: the delivery file's when it covers the project's repositories (it adds PR size), else GitHub's report. */}
                {review || !board!.now ? <DeliveryTile r={review} wide={!board!.now} /> : <ReviewTile b={board!} />}
                {board!.now && <PhasesTile b={board!} />}
                {board!.now && state.settings.costs && <CreditsTile b={board!} price={projectCreditPrice(state.costs)} currency={state.costs.currency} />}
              </div>
            </>
          )}
        </>
      )}

      {!blank && (
        <section aria-labelledby="project-files-h" className="space-y-3 rounded-lg border bg-card p-4">
          <h2 id="project-files-h" className="text-base font-semibold tracking-tight">Files for this project</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>{`${REPO_FILE[0].toUpperCase()}${REPO_FILE.slice(1)}`}: merged pull requests, the share an agent wrote, and time to first review. Your GitHub admin downloads it for the organisation. It has no names in it.</li>
            <li>{`${USAGE_FILE[0].toUpperCase()}${USAGE_FILE.slice(1)}`}: phases and credits of the people on the roster.</li>
            <li>{`${DELIVERY_FILE[0].toUpperCase()}${DELIVERY_FILE.slice(1)}`}: time to first review and pull request size, from GitHub or Azure Repos. Your AI agent makes it with the delivery kit; it has no names in it.</li>
          </ul>
          {scope && (
            <p className="text-sm" data-testid="repos-loaded">
              {`Repository report: ${board!.reposLoaded.length ? `${board!.reposLoaded.length} of ${scope.repos.length} repositories` : "none of the project's repositories yet"}.`}
              {notLoaded.length > 0 && board!.reposLoaded.length > 0 && ` Not in it: ${notLoaded.join(", ")}.`}
              {` Delivery file: ${inDelivery ? `${inDelivery} of ${scope.repos.length} repositories` : "none of the project's repositories yet"}.`}
              {` Usage export: ${board!.matched === null ? `fewer than ${board!.floor}` : board!.matched} of ${people(scope.members.length)} on the roster found.`}
              {" "}If your code is in Azure Repos, the GitHub report has no pull requests for it: the delivery file covers that.
            </p>
          )}
          <FileButton label="Load files" multiple accept=".ndjson,.jsonl,.csv" icon={FileUp} variant="outline" onFiles={(f) => void loadFiles(f)} />
        </section>
      )}

      {!blank && (
        <section aria-labelledby="project-privacy-h" className="space-y-2 rounded-lg border bg-card p-4">
          <h2 id="project-privacy-h" className="flex items-center gap-2 text-base font-semibold tracking-tight"><ShieldCheck className="size-4" aria-hidden="true" />Who sees what</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>{`Totals for the project only, never one person, and nothing under ${floor} people.`}</li>
            <li>Files stay in this browser tab. Nothing leaves it unless you save a team pack.</li>
            <li>People choose to share their own profiles.</li>
          </ul>
          <p className="text-sm text-muted-foreground">If your company has a works council, it may still ask what the numbers are for, who sees the roster, and how long files are kept. Agree that before you share the board.</p>
        </section>
      )}

      <BoardLinks current="project" />
    </div>
  );
}
