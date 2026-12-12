import { toast } from "sonner";
import { Copy, Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FLUENCY_COMMAND, FLUENCY_NODE, STAGE_LABELS, type FluencySummary } from "@/data/fluency";

// ---------- Command tip next to the upload ----------
export function FluencyCommandTip() {
  const copy = async () => {
    try { await navigator.clipboard.writeText(FLUENCY_COMMAND); toast.success("Command copied"); }
    catch { toast.error("Copy is blocked here. Select the command and copy it by hand."); }
  };
  return (
    <div className="space-y-2 rounded-md bg-muted/60 p-3 text-sm">
      <p className="flex items-center gap-2 font-medium"><Terminal className="size-4" aria-hidden="true" />Get your file: run this in a terminal</p>
      <div className="flex items-center gap-2">
        <code tabIndex={0} aria-label={`Command: ${FLUENCY_COMMAND}`} className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap rounded border bg-background px-2 py-1.5 font-mono text-xs">{FLUENCY_COMMAND}</code>
        <Button type="button" size="sm" variant="outline" onClick={() => void copy()} aria-label="Copy command"><Copy aria-hidden="true" />Copy</Button>
      </div>
      <ul className="list-disc space-y-0.5 pl-5 text-xs text-muted-foreground">
        <li>Needs {FLUENCY_NODE}. The first run can take a few minutes on a long history.</li>
        <li>It reads the Copilot session logs on your machine (VS Code, Copilot CLI, Visual Studio, JetBrains). No VS Code or server needed.</li>
        <li>Then attach the <span className="font-mono">fluency.json</span> it creates. Use the same machine you code on most.</li>
      </ul>
    </div>
  );
}

// ---------- Compact summary in the form ----------
export function FluencyFileSummary({ f }: { f: FluencySummary }) {
  if (!f.categories?.length) {
    return <p className="text-xs text-muted-foreground">{f.values?.length ?? 0} values kept from an older export format.</p>;
  }
  return (
    <div className="space-y-2">
      {f.overallStage && <p className="text-sm">Overall: <span className="font-medium">{STAGE_LABELS[f.overallStage - 1]}</span> (stage {f.overallStage} of 4)</p>}
      <ul className="grid gap-x-4 gap-y-1 text-xs sm:grid-cols-2">
        {f.categories.map((c) => (
          <li key={c.qid} className="flex items-center justify-between gap-2"><span>{c.name}</span><StageBar stage={c.stage} /></li>
        ))}
      </ul>
    </div>
  );
}

function StageBar({ stage, label = true }: { stage?: number; label?: boolean }) {
  return (
    <span className="flex items-center gap-1">
      {/* A span can't carry aria-label (axe aria-prohibited-attr): the stage is given as hidden text instead. */}
      <span className="sr-only">{stage ? STAGE_LABELS[stage - 1] : "Not available"}</span>
      {[1, 2, 3, 4].map((i) => <span key={i} className={cn("h-2 w-5 rounded-sm", stage && i <= stage ? "bg-primary" : "bg-muted")} aria-hidden="true" />)}
      {label && <span className="ml-1 w-20 text-xs" aria-hidden="true">{stage ? STAGE_LABELS[stage - 1] : "–"}</span>}
    </span>
  );
}

// ---------- Personal detail on the profile ----------
