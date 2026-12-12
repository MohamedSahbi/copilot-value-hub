import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Download, FileUp, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LiveStatus } from "@/components/live-status";
import type { Response } from "@/data/assessment";
import { describeSkipped, skippedCount, type Skipped } from "@/data/schemas";
import { parseHandles, parseNdjson, summarizeMetrics, type NdjsonLine, type UserMetric } from "@/data/files";
import { FileButton } from "@/features/shared";
import { ALL, download, slug, today } from "@/features/util";
import { track } from "@/lib/stats";
import { describeAdded, fileEntry, type FileEntry } from "@/data/file-history";
import { readUsageLines } from "@/data/read-usage";
import type { ToolActivityDay } from "@/data/canonical";

export function SplitMetrics({ records, circleName, onLoad }: { records: Response[]; circleName: string; onLoad: (m: UserMetric[], activity: ToolActivityDay[], entry: FileEntry) => string[] | null }) {
  const [source, setSource] = useState<{ name: string; size: number; lines: NdjsonLine[]; skipped: Skipped } | null>(null);
  const [handlesText, setHandlesText] = useState("");
  const [team, setTeam] = useState(ALL);
  const [status, setStatus] = useState("");
  const teams = useMemo(() => [...new Set(records.map((r) => r.team))].sort(), [records]);
  const handles = parseHandles(handlesText);
  const wanted = new Set(handles.map((h) => h.toLowerCase()));
  const kept = source ? source.lines.filter((l) => wanted.has(l.login.toLowerCase())) : [];
  const found = new Set(kept.map((l) => l.login.toLowerCase()));
  const missing = handles.filter((h) => !found.has(h.toLowerCase()));
  const allUsers = source ? new Set(source.lines.map((l) => l.login.toLowerCase())).size : 0;

  const onFile = async (file: File) => {
    try {
      const parsed = parseNdjson(await file.text());
      if (!parsed.lines.length) { toast.error("No user rows found. Use a users-1-day or users-28-day NDJSON report."); return; }
      setSource({ name: file.name, size: file.size, ...parsed });
      setStatus(`Loaded ${parsed.lines.length} rows.`);
    } catch {
      toast.error("This file could not be read.");
    }
  };

  const fillFromResponses = () => {
    const list = records.filter((r) => (team === ALL || r.team === team) && r.handle).map((r) => r.handle!);
    setHandlesText(list.join("\n"));
    setStatus(`${list.length} handles added.`);
  };

  return (
    <section aria-labelledby="split-h" className="space-y-4 rounded-lg border bg-card p-4">
      <div className="space-y-1">
        <h2 id="split-h" className="font-semibold">Split the company usage export per team</h2>
        <p className="max-w-prose text-sm text-muted-foreground">For admins with GitHub's company report: keep only the rows of the people you name, then load that slice here or download it for their lead. Nothing else in the report is kept.</p>
      </div>
    <div className="grid gap-6 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
      <div className="space-y-5">
        <h3 id="split-in" className="font-medium">1. Company report</h3>
        <div className="flex flex-wrap items-center gap-3">
          <FileButton label="Choose NDJSON report" variant="outline" accept=".ndjson,.jsonl,.json,.txt" icon={FileUp} onFiles={(f) => void onFile(f[0])} />
          {source && <p className="text-sm"><span className="font-medium">{source.name}</span> · {source.lines.length} rows · {allUsers} users{skippedCount(source.skipped) > 0 && ` · ${describeSkipped(source.skipped, "line")}`}</p>}
        </div>

        <h3 id="split-members-h" className="border-t pt-4 font-medium">2. Circle members</h3>
        <div className="flex flex-wrap items-end gap-2">
          <div className="grid gap-1">
            <Label htmlFor="split-team" className="text-xs text-muted-foreground">Team</Label>
            <Select value={team} onValueChange={setTeam}>
              <SelectTrigger id="split-team" size="sm" className="min-w-44"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value={ALL}>All teams</SelectItem>{teams.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <Button variant="outline" size="sm" onClick={fillFromResponses}>Use handles from responses</Button>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="split-handles">GitHub handles</Label>
          <Textarea id="split-handles" rows={8} value={handlesText} onChange={(e) => setHandlesText(e.target.value)} placeholder="one per line, or comma-separated" />
          <p className="text-xs text-muted-foreground tabular-nums">{handles.length} handles</p>
        </div>
      </div>

      <div className="space-y-4">
        <h3 id="split-out" className="font-medium">3. Slice</h3>
        {!source || handles.length === 0 ? (
          <p className="text-sm text-muted-foreground">Needs a report and at least one handle.</p>
        ) : (
          <>
            <dl className="grid grid-cols-3 gap-3 text-sm">
              <div className="rounded-md border p-3"><dt className="text-muted-foreground">Users kept</dt><dd className="text-2xl font-semibold tabular-nums">{found.size}</dd></div>
              <div className="rounded-md border p-3"><dt className="text-muted-foreground">Rows kept</dt><dd className="text-2xl font-semibold tabular-nums">{kept.length}</dd></div>
              <div className="rounded-md border p-3"><dt className="text-muted-foreground">Users left out</dt><dd className="text-2xl font-semibold tabular-nums">{allUsers - found.size}</dd></div>
            </dl>
            {missing.length > 0 && (
              <div className="rounded-md border border-amber-700 p-3 text-sm">
                <p className="font-medium">Not in the report ({missing.length})</p>
                <p className="mt-1 break-words text-muted-foreground">{missing.join(", ")}</p>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <Button disabled={!kept.length} onClick={() => {
                download(`metrics-slice-${slug(circleName || (team !== ALL ? team : "circle"))}-${today()}.ndjson`, kept.map((l) => l.raw).join("\n") + "\n", "application/x-ndjson");
                setStatus(`Slice with ${found.size} users downloaded.`);
                track("metrics-slice-downloaded");
              }}><Download aria-hidden="true" />Download slice</Button>
              <Button variant="outline" disabled={!kept.length} onClick={() => {
                if (!source) return;
                // The teams that got their baseline from this slice, or null when nothing was loaded.
                const based = onLoad(summarizeMetrics(kept).map((m) => ({ ...m, file: source.name })), readUsageLines(kept, {}).activity, fileEntry(source, "loaded", `a slice: ${describeAdded({ users: found.size })}`, "split"));
                if (!based) return;
                const baseline = based.length ? `, and a baseline for ${based.join(", ")}: later usage exports are compared with this one` : "";
                toast.success(`Usage metrics for ${found.size} users loaded into the board${baseline}`);
                setStatus(`Loaded ${found.size} users into the board${baseline}.`);
              }}><Upload aria-hidden="true" />Load slice into this board</Button>
            </div>
          </>
        )}
      </div>
    </div>
      <LiveStatus>{status}</LiveStatus>
    </section>
  );
}
