import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Check, ChevronDown, Circle, FileUp, FolderOpen, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import type { FluencySummary, Response } from "@/data/assessment";
import { FluencyCommandTip } from "@/features/fluency-view";
import { KitDownload } from "@/features/kit";
import { FileButton } from "@/features/shared";

/** "Loaded" or "Not loaded", in words: the icon only repeats it. */
function FileState({ loaded }: { loaded: boolean }) {
  return loaded
    ? <span className="inline-flex items-center gap-1 text-xs font-medium text-primary"><Check className="size-3.5" aria-hidden="true" />Loaded</span>
    : <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Circle className="size-3" aria-hidden="true" />Not loaded</span>;
}

function FileRow({ name, loaded, detail, action, children }: { name: string; loaded: boolean; detail: ReactNode; action: ReactNode; children?: ReactNode }) {
  return (
    <li className="space-y-2 p-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-0.5">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1"><span className="text-sm font-medium">{name}</span><FileState loaded={loaded} /></p>
          <div className="text-xs text-muted-foreground">{detail}</div>
        </div>
        <div className="shrink-0">{action}</div>
      </div>
      {children}
    </li>
  );
}

/** Files loaded on this page, each with its own Remove. */
function LoadedList({ label, names, onRemove }: { label: string; names: readonly string[]; onRemove: (i: number) => void }) {
  if (!names.length) return null;
  return (
    <ul className="space-y-1 text-sm" aria-label={label}>
      {names.map((n, i) => (
        <li key={`${n}-${i}`} className="flex flex-wrap items-center gap-2">
          <span className="min-w-0 break-all font-mono text-xs">{n}</span>
          <Button type="button" variant="ghost" size="sm" onClick={() => onRemove(i)}><X aria-hidden="true" />Remove<span className="sr-only"> {n}</span></Button>
        </li>
      ))}
    </ul>
  );
}

const ASK = <>Ask your agent (GitHub Copilot or Claude Code): "gather my files for Copilot Value Hub". It asks before it looks in your Downloads folder, runs the AI Fluency command and puts everything in one folder.</>;
const ADMIN = "The usage export needs an org admin: ask yours, or your lead, for a file with only your rows, and save it in the same folder.";

/**
 * "Load my files" (decision 183): the folder the kit fills, `copilot-value-hub-data/me`, in one pick. The page sorts the
 * files by what is inside them. Until the kit's files (AI Fluency, usage) are in, its skill comes first, as steps 1 and 2
 * (Mohamed, 11 Dec); after that it folds away under "No folder yet?". A profile file alone doesn't fold it: the kit is still needed.
 */
function LoadMyFiles({ onFiles, first }: { onFiles: (files: File[]) => void; first: boolean }) {
  const button = (
    <div className="flex flex-wrap items-center gap-3">
      <FileButton label="Load my files" accept=".json,.ndjson,.jsonl,application/json" folder icon={FolderOpen} variant="outline" onFiles={onFiles} />
      <span className="text-muted-foreground">Pick the folder <code className="rounded bg-muted px-1 font-mono text-xs">copilot-value-hub-data/me</code> in your home folder: every file below loads at once.</span>
    </div>
  );
  if (first) {
    return (
      <ol className="list-decimal space-y-3 pl-5 text-sm" data-testid="load-my-files">
        <li><KitDownload /></li>
        <li>{ASK} <span className="text-muted-foreground">{ADMIN}</span></li>
        <li className="space-y-1"><span className="block">Load the folder:</span>{button}</li>
      </ol>
    );
  }
  return (
    <div className="space-y-2 text-sm" data-testid="load-my-files">
      {button}
      <Collapsible>
        <CollapsibleTrigger asChild>
          <Button variant="link" size="sm" className="h-auto p-0 has-[>svg]:px-0">No folder yet? Fill it with your AI agent<ChevronDown aria-hidden="true" /></Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="pt-2">
          <ol className="list-decimal space-y-2 pl-5"><li><KitDownload /></li><li>{ASK}</li><li>{ADMIN}</li></ol>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}

/**
 * "Your files" on `/me` (U1, Mohamed's pick 11 Dec): the one place that names every file the page takes, loads them
 * all with "Load my files", and adds or removes them one at a time. The cards above only show what the files fill.
 */
export function YourFilesCard({ own, results, openProfile, fluency, usage, onFolder }: {
  /** The profile open on this page, its results with older files' merged in, and the button that opens one (with its own checks, ADR-0010). */
  own?: Response;
  results: number;
  openProfile: ReactNode;
  /** Off when the Circle has AI Fluency off: the row is left out. */
  fluency?: { fromProfile: number; files: readonly FluencySummary[]; onLoad: (f: File) => void; onRemove: (i: number) => void };
  usage: { files: readonly string[]; elsewhere: boolean; onLoad: (f: File) => void; onRemove: (name: string) => void };
  onFolder: (files: File[]) => void;
}) {
  const fluencyLoaded = !!fluency && fluency.fromProfile + fluency.files.length > 0;
  return (
    <section aria-labelledby="me-files-h" className="space-y-4 rounded-lg border p-4 sm:p-5">
      <div className="space-y-1">
        <h2 id="me-files-h" className="text-base font-semibold">Your files</h2>
        <p className="text-sm text-muted-foreground">
          Measured data from your own files, shown beside your answers and never merged with them. Your browser may say it will "upload" them: they stay in this tab and never reach your lead.
        </p>
      </div>
      <LoadMyFiles onFiles={onFolder} first={!fluencyLoaded && !usage.files.length && !usage.elsewhere} />
      <ul className="divide-y rounded-md border" aria-label="Files this page takes, one at a time">
        <FileRow name="Your profile file" loaded={!!own} action={openProfile}
          detail={own
            ? <>{own.name || own.handle || "Your profile"}, {own.team}: {results} {results === 1 ? "result" : "results"}</>
            : "Your earlier results and goal, so you see what changed. You make it on this page after answering."} />
        {fluency && (
          <FileRow name="AI Fluency file" loaded={fluencyLoaded}
            action={<FileButton label={fluencyLoaded ? "Add another" : "Add one"} srLabel="AI Fluency file" accept=".json,application/json" variant="outline" size="sm" icon={FileUp} onFiles={(x) => fluency.onLoad(x[0])} />}
            detail={<>Your stage, from the Copilot logs on your machine. One file per machine; only stages, tips and counts are kept, never prompts or paths.{fluency.fromProfile > 0 && ` ${fluency.fromProfile} in your profile file.`}</>}>
            <LoadedList label="AI Fluency files loaded here" names={fluency.files.map((x) => x.fileName ?? "AI Fluency file")} onRemove={fluency.onRemove} />
            {!fluencyLoaded && (
              <Collapsible>
                <CollapsibleTrigger asChild><Button variant="link" size="sm" className="h-auto p-0 has-[>svg]:px-0">How to make it<ChevronDown aria-hidden="true" /></Button></CollapsibleTrigger>
                <CollapsibleContent className="pt-2"><FluencyCommandTip /></CollapsibleContent>
              </Collapsible>
            )}
          </FileRow>
        )}
        <FileRow name="GitHub Copilot usage export" loaded={usage.files.length > 0 || usage.elsewhere}
          action={<FileButton label={usage.files.length ? "Add another" : "Add one"} srLabel="usage export" accept=".ndjson,.jsonl" variant="outline" size="sm" icon={FileUp} onFiles={(x) => usage.onLoad(x[0])} />}
          detail="Your phase, from an NDJSON file. Only an org admin can download it: your lead can give you a file with only your rows, from Files & data › Split per team.">
          <LoadedList label="Usage exports loaded here" names={usage.files} onRemove={(i) => usage.onRemove(usage.files[i])} />
          {usage.elsewhere && (
            <p className="text-xs text-muted-foreground">
              Loaded in <Link to="/files" state={{ section: "usage" }} className="underline underline-offset-4 hover:text-foreground">Files & data</Link>: remove it there.
            </p>
          )}
        </FileRow>
      </ul>
    </section>
  );
}
