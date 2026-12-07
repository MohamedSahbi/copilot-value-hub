import { useState } from "react";
import { toast } from "sonner";
import { Download, FileUp, Package, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/states";
import { LiveStatus } from "@/components/live-status";
import { useConfirm } from "@/hooks/use-confirm";
import { enabledPillars, overall, scoreResponse, toRow, type HubSettings, type Response } from "@/data/assessment";
import { metricFor, parseHubJson, parseNdjson, summarizeMetrics, teamPack, type UserMetric } from "@/data/files";
import { FileButton, LevelBadge, StorageNote } from "@/features/shared";
import { download, slug, today } from "@/features/util";
import { parseCsv, toCsv } from "@/lib/csv";

export interface HubState { records: Response[]; metrics: UserMetric[]; settings: HubSettings }
export type Commit = (change: (s: HubState) => HubState) => boolean;

function mergeMetrics(cur: UserMetric[], add: UserMetric[]) {
  const keys = new Set(add.map((m) => m.login.toLowerCase()));
  return [...cur.filter((m) => !keys.has(m.login.toLowerCase())), ...add];
}

export function DataView({ state, commit, onOpenProfile }: { state: HubState; commit: Commit; onOpenProfile: (id: string) => void }) {
  const { records, metrics, settings } = state;
  const pillars = enabledPillars(settings);
  // Team level: files are listed so the lead can manage them, but no single scores or profiles (ADR-0010).
  const teamLevel = settings.visibility === "team";
  const confirm = useConfirm();
  const [msg, setMsg] = useState("");
  const [seq, setSeq] = useState(0);
  const announce = (m: string) => { setSeq((n) => n + 1); setMsg(m); };

  const onFiles = async (files: File[]) => {
    const profiles: Response[] = [];
    let newMetrics: UserMetric[] = [];
    let newSettings: HubSettings | undefined;
    const problems: string[] = [];
    for (const [fi, file] of files.entries()) {
      const lower = file.name.toLowerCase();
      try {
        if (lower.endsWith(".ndjson") || lower.endsWith(".jsonl")) {
          const { lines } = parseNdjson(await file.text());
          if (!lines.length) problems.push(`${file.name}: no user rows`);
          newMetrics = mergeMetrics(newMetrics, summarizeMetrics(lines));
        } else if (lower.endsWith(".json")) {
          const res = parseHubJson(JSON.parse(await file.text()), `imp-${Date.now().toString(36)}-${fi}`);
          if (res.error) { problems.push(`${file.name}: ${res.error}`); continue; }
          if (!res.profiles.length && !res.metrics?.length) problems.push(`${file.name}: no profiles found`);
          profiles.push(...res.profiles);
          if (res.metrics) newMetrics = mergeMetrics(newMetrics, res.metrics);
          if (res.settings) newSettings = res.settings;
        } else {
          if (!lower.endsWith(".csv")) { problems.push(`${file.name}: use CSV (save Excel files as CSV first)`); continue; }
          const rows = parseCsv(await file.text());
          const res = parseHubJson(rows, `imp-${Date.now().toString(36)}-${fi}`);
          if (!res.profiles.length) problems.push(`${file.name}: no rows with a known role and a team`);
          profiles.push(...res.profiles);
        }
      } catch {
        problems.push(`${file.name}: could not be read`);
      }
    }
    if (problems.length) toast.error(problems.join(" · "));
    if (!profiles.length && !newMetrics.length) return;
    const ok = commit((cur) => {
      const ids = new Set(profiles.map((p) => p.id));
      return {
        records: [...cur.records.filter((c) => !ids.has(c.id)), ...profiles],
        metrics: mergeMetrics(cur.metrics, newMetrics),
        settings: newSettings ?? cur.settings,
      };
    });
    if (ok) {
      const parts = [profiles.length && `${profiles.length} profiles`, newMetrics.length && `usage metrics for ${newMetrics.length} users`, newSettings && "Circle settings"].filter(Boolean);
      toast.success(`Loaded ${parts.join(", ")}`);
      announce(`Loaded ${parts.join(", ")}.`);
    }
  };

  const name = slug(settings.circleName || "circle");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <FileButton label="Load files" multiple accept=".json,.ndjson,.jsonl,.csv" icon={FileUp} onFiles={(f) => void onFiles(f)} />
        <Button variant="outline" disabled={!records.length} onClick={() => {
          download(`team-pack-${name}-${today()}.json`, JSON.stringify(teamPack(records, metrics, settings), null, 2), "application/json");
          announce("Team pack downloaded.");
        }}><Package aria-hidden="true" />Save team pack</Button>
        <Button variant="outline" disabled={!records.length} onClick={() => {
          download(`self-assessments-${name}-${today()}.csv`, toCsv(records.map(toRow) as Record<string, unknown>[]), "text/csv");
        }}><Download aria-hidden="true" />Export CSV</Button>
        <div className="ml-auto"><StorageNote /></div>
      </div>
      <p className="text-xs text-muted-foreground">Accepts profile files, team packs, usage-metrics NDJSON, and CSV exports. Several files at once.</p>
      <LiveStatus>{msg ? `${msg} ${seq}` : ""}</LiveStatus>

      <section aria-labelledby="resp-h" className="space-y-2">
        <h2 id="resp-h" className="font-semibold">Profiles <span className="font-normal text-muted-foreground tabular-nums">({records.length})</span></h2>
        {teamLevel && <p className="max-w-prose text-sm text-muted-foreground">This Circle is set to team level, so single scores and profiles are not shown. Names and handles are listed so you can manage the files and match usage data.</p>}
        {records.length === 0 ? <EmptyState title="No profiles" description="Load files or fill in the assessment." /> : (
          <div className="overflow-x-auto rounded-lg border bg-card">
            <Table>
              <TableCaption className="sr-only">All self-assessment profiles</TableCaption>
              <TableHeader><TableRow>
                <TableHead scope="col">Name</TableHead><TableHead scope="col">GitHub handle</TableHead><TableHead scope="col">Role</TableHead><TableHead scope="col">Team</TableHead>
                <TableHead scope="col">Submitted</TableHead>{!teamLevel && <TableHead scope="col">Overall</TableHead>}<TableHead scope="col">Usage metrics</TableHead><TableHead scope="col"><span className="sr-only">Actions</span></TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {records.map((r, i) => (
                  <TableRow key={r.id}>
                    <TableHead scope="row" className="font-medium">{r.name || "Anonymous"}</TableHead>
                    <TableCell>{r.handle || "–"}</TableCell>
                    <TableCell>{r.role}</TableCell><TableCell>{r.team}</TableCell>
                    <TableCell className="tabular-nums">{new Date(r.submittedAt).toLocaleDateString()}</TableCell>
                    {!teamLevel && <TableCell><LevelBadge score={overall(scoreResponse(r, pillars, settings.mindsetQuestions))} /></TableCell>}
                    <TableCell>{metricFor(metrics, r.handle) ? "Matched" : "–"}</TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      {!teamLevel && <Button variant="ghost" size="sm" onClick={() => onOpenProfile(r.id)}>Profile</Button>}
                      <Button variant="ghost" size="icon" aria-label={`Delete profile ${i + 1}, ${r.name || "Anonymous"}`} onClick={async () => {
                        if (!(await confirm({ title: "Delete this profile?", destructive: true, confirmLabel: "Delete" }))) return;
                        if (commit((cur) => ({ ...cur, records: cur.records.filter((c) => c.id !== r.id) }))) announce(`Deleted profile. ${records.length - 1} left.`);
                      }}><Trash2 aria-hidden="true" /></Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      <section aria-labelledby="met-h" className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="met-h" className="font-semibold">Usage metrics <span className="font-normal text-muted-foreground tabular-nums">({metrics.length} users)</span></h2>
          {metrics.length > 0 && (
            <Button variant="outline" size="sm" onClick={async () => {
              if (!(await confirm({ title: "Remove all usage metrics from this board?", destructive: true, confirmLabel: "Remove" }))) return;
              if (commit((cur) => ({ ...cur, metrics: [] }))) announce("Usage metrics removed.");
            }}><Trash2 aria-hidden="true" />Remove usage metrics</Button>
          )}
        </div>
        {metrics.length === 0 ? <p className="text-sm text-muted-foreground">None loaded.</p> : (
          <div className="overflow-x-auto rounded-lg border bg-card">
            <Table>
              <TableCaption className="sr-only">Usage metrics per GitHub user</TableCaption>
              <TableHeader><TableRow>
                <TableHead scope="col">GitHub handle</TableHead><TableHead scope="col" className="text-right">Active days</TableHead>
                <TableHead scope="col" className="text-right">Interactions</TableHead><TableHead scope="col" className="text-right">Code generations</TableHead>
                <TableHead scope="col" className="text-right">Acceptances</TableHead><TableHead scope="col">Agent</TableHead><TableHead scope="col">Chat</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {[...metrics].sort((a, b) => a.login.localeCompare(b.login)).map((m) => (
                  <TableRow key={m.login}>
                    <TableHead scope="row" className="font-medium">{m.login}</TableHead>
                    <TableCell className="text-right tabular-nums">{m.activeDays} / {m.days}</TableCell>
                    <TableCell className="text-right tabular-nums">{m.interactions}</TableCell>
                    <TableCell className="text-right tabular-nums">{m.generations}</TableCell>
                    <TableCell className="text-right tabular-nums">{m.acceptances}</TableCell>
                    <TableCell>{m.usedAgent ? "Yes" : "No"}</TableCell><TableCell>{m.usedChat ? "Yes" : "No"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </div>
  );
}
