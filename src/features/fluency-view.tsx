import type { ReactNode } from "react";
import { toast } from "sonner";
import { Copy, ExternalLink, Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { QUESTIONS, type Response } from "@/data/assessment";
import {
  fluencyOf,
  FLUENCY_COMMAND, FLUENCY_NODE, STAGE_LABELS, STAGE_VALUES, fileStage,
  type FluencySignals, type FluencySummary, type ModelStyle,
} from "@/data/fluency";
import { HowCalculated } from "@/features/shared";

const FLUENCY_QS = QUESTIONS.filter((q) => q.section === "AI fluency" && q.pillar);
const STAGE_TONE = ["bg-red-700", "bg-amber-700", "bg-sky-700", "bg-green-700"];
const fmt = (n: number) => n.toLocaleString("en-US");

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
        <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap rounded border bg-background px-2 py-1.5 font-mono text-xs">{FLUENCY_COMMAND}</code>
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
    <span className="flex items-center gap-1" aria-label={stage ? STAGE_LABELS[stage - 1] : "Not available"}>
      {[1, 2, 3, 4].map((i) => <span key={i} className={cn("h-2 w-5 rounded-sm", stage && i <= stage ? "bg-primary" : "bg-muted")} aria-hidden="true" />)}
      {label && <span className="ml-1 w-20 text-xs" aria-hidden="true">{stage ? STAGE_LABELS[stage - 1] : "–"}</span>}
    </span>
  );
}

// ---------- Personal detail on the profile ----------
const STYLE_TEXT: Record<ModelStyle, string> = {
  "Model loyalist": "Mostly one model. Fine for focus; try Auto or a cheaper model for routine work.",
  Mixed: "Switches models now and then. A healthy middle.",
  "Model explorer": "Tries many models. Good for learning; note which one fits which task so experiments don't cost extra credits.",
};

function Stat({ k, v, hint }: { k: string; v: string | number; hint?: string }) {
  return (
    <div className="rounded-md border p-2">
      <dt className="text-xs text-muted-foreground">{k}</dt>
      <dd className="font-semibold tabular-nums">{v}</dd>
      {hint && <dd className="text-xs text-muted-foreground">{hint}</dd>}
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h4 className="mb-2 text-sm font-medium">{title}</h4>
      <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">{children}</dl>
    </div>
  );
}

function Signals({ s }: { s: FluencySignals }) {
  const mix = Object.entries(s.workMix ?? {}).sort((a, b) => b[1] - a[1]);
  const mixTotal = mix.reduce((a, [, v]) => a + v, 0) || 1;
  const surfaces = Object.entries(s.surfaces ?? {}).sort((a, b) => b[1] - a[1]);
  return (
    <div className="space-y-4">
      <Group title="Sessions">
        {s.sessions !== undefined && <Stat k="Sessions" v={s.sessions} />}
        {s.activeHours !== undefined && <Stat k="Active time" v={`${s.activeHours} h`} hint="Interacting + waiting on the agent" />}
        {s.avgTurns !== undefined && <Stat k="Turns per session" v={s.avgTurns} hint={s.multiTurnPct !== undefined ? `${s.multiTurnPct}% multi-turn` : undefined} />}
      </Group>
      {mix.length > 0 && (
        <div>
          <h4 className="mb-2 text-sm font-medium">Work mix (main task per session)</h4>
          <div className="flex h-3 overflow-hidden rounded" aria-hidden="true">
            {mix.map(([k, v], i) => <div key={k} className={cn(["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4", "bg-chart-5"][i % 5])} style={{ width: `${(v / mixTotal) * 100}%` }} />)}
          </div>
          <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
            {mix.map(([k, v], i) => <li key={k} className="flex items-center gap-1.5"><span className={cn("size-2.5 rounded-sm", ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4", "bg-chart-5"][i % 5])} aria-hidden="true" />{k} {Math.round(v)}</li>)}
          </ul>
        </div>
      )}
      <Group title="Agents and tools">
        {s.autonomousTurns !== undefined && <Stat k="Autonomous turns" v={s.autonomousTurns} hint={s.planTurns ? `${s.planTurns} plan-first` : undefined} />}
        {s.delegationSessions !== undefined && <Stat k="Sessions delegating to sub-agents" v={s.delegationSessions} />}
        {s.toolCalls !== undefined && <Stat k="Tool calls" v={fmt(s.toolCalls)} hint={s.toolFailPct !== undefined ? `${s.toolFailPct}% failed` : undefined} />}
        {s.mcpCalls !== undefined && <Stat k="MCP calls" v={s.mcpCalls} hint={`${s.mcpServers ?? 0} server(s)${s.mcpFailPct !== undefined ? ` · ${s.mcpFailPct}% failed` : ""}`} />}
        {s.oneShotEditPct !== undefined && <Stat k="Edits right first time" v={`${s.oneShotEditPct}%`} hint={`of ${s.editTurns} edit turns`} />}
        {s.userCorrections !== undefined && <Stat k="Times you corrected the agent" v={s.userCorrections} hint={s.sessionsWithUserCorrections !== undefined ? `in ${s.sessionsWithUserCorrections} sessions` : undefined} />}
      </Group>
      <Group title="Models">
        {s.modelStyle && <Stat k="Model behaviour" v={s.modelStyle} hint={s.switchPct !== undefined ? `switched in ${s.switchPct}% of sessions` : undefined} />}
        {s.models && <Stat k="Models used" v={s.models.length} hint={s.avgModelsPerSession !== undefined ? `${s.avgModelsPerSession} per session` : undefined} />}
        {s.autoPct !== undefined && <Stat k="Sessions on Auto" v={`${s.autoPct}%`} />}
      </Group>
      {s.modelStyle && <p className="text-xs text-muted-foreground">{STYLE_TEXT[s.modelStyle]}</p>}
      <Group title="Customisation and context">
        {s.reposWorked !== undefined && <Stat k="Repos with instructions" v={`${s.reposCustomized ?? "?"} of ${s.reposWorked}`} />}
        {s.skillCalls !== undefined && <Stat k="Skill calls" v={s.skillCalls} hint={s.skills ? `${s.skills.length} different skills` : undefined} />}
        {s.contextRefs !== undefined && <Stat k="Explicit context references" v={s.contextRefs} />}
      </Group>
      {(surfaces.length > 0 || s.skills) && (
        <div className="flex flex-wrap gap-1.5 text-xs">
          {surfaces.map(([k, v]) => <Badge key={k} variant="outline">{k}: {v}</Badge>)}
          {s.skills?.map((k) => <Badge key={k} variant="secondary">{k}</Badge>)}
        </div>
      )}
    </div>
  );
}

export function FluencyDetail({ r }: { r: Response }) {
  const f = fluencyOf(r);
  if (!f) return null;
  if (!f.categories?.length) {
    return (
      <div>
        <h3 className="mb-2 text-sm font-medium">AI Fluency file · older format</h3>
        <ul className="space-y-0.5 text-xs">{(f.values ?? []).slice(0, 8).map((v) => <li key={v.key} className="flex justify-between gap-2"><span className="truncate">{v.key}</span><span className="tabular-nums">{String(v.value)}</span></li>)}</ul>
      </div>
    );
  }
  const tips = f.categories.flatMap((c) => c.tips.map((t) => ({ c: c.name, t })));
  const differ = FLUENCY_QS.filter((q) => {
    const self = STAGE_VALUES.indexOf(String(r.answers[q.id]) as (typeof STAGE_VALUES)[number]) + 1;
    const file = fileStage(f, q.id);
    return self > 0 && file && Math.abs(self - file) >= 2;
  });
  return (
    <section aria-labelledby="flu-file-h" className="space-y-4 rounded-lg border bg-card p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="flu-file-h" className="font-semibold">{(r.fluency?.length ?? 0) > 1 ? `From your ${r.fluency!.length} AI Fluency files` : "From your AI Fluency file"}</h2>
        <p className="text-xs text-muted-foreground">
          {f.overallStage ? `Overall ${STAGE_LABELS[f.overallStage - 1]} · ` : ""}last 30 days{f.generatedAt ? ` up to ${f.generatedAt.slice(0, 10)}` : ""}
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">Self-rating against the file, per category</caption>
          <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1 font-medium">Category</th><th className="py-1 font-medium">You said</th><th className="py-1 font-medium">File shows</th></tr></thead>
          <tbody>
            {FLUENCY_QS.map((q) => {
              const self = STAGE_VALUES.indexOf(String(r.answers[q.id]) as (typeof STAGE_VALUES)[number]) + 1;
              return (
                <tr key={q.id} className="border-t">
                  <td className="py-1.5">{q.prompt}</td>
                  <td className="py-1.5"><StageBar stage={self || undefined} /></td>
                  <td className="py-1.5"><StageBar stage={fileStage(f, q.id)} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {differ.length > 0 && (
        <p className="rounded-md border p-2 text-xs">
          Your rating and the file differ by two stages or more in {differ.map((q) => q.prompt).join(", ")}. Neither is wrong: the file only sees the last 30 days on this machine, and you know work it cannot see. Worth a look, not a correction.
        </p>
      )}
      {f.signals && <Signals s={f.signals} />}
      {tips.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-medium">Coaching tips from the extension</h3>
          <ul className="space-y-2 text-sm">
            {tips.map(({ c, t }, i) => (
              <li key={i} className="space-y-0.5">
                <p><span className="font-medium">{c}:</span> {t.text}</p>
                {t.links.length > 0 && (
                  <p className="flex flex-wrap gap-x-3 text-xs">
                    {t.links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 text-primary underline-offset-2 hover:underline">{l.label}<ExternalLink className="size-3" aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a>)}
                  </p>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">These come from the extension itself, so they stay current with its releases.</p>
        </div>
      )}
      <HowCalculated>
        <ul className="space-y-1.5">
          <li>Stages and tips are the extension's own scoring from your local Copilot session logs, last 30 days, one file per machine. Work outside Copilot, or on a machine with no file, is not included.</li>
          {(r.fluency?.length ?? 0) > 1 && <li>Files from {r.fluency!.map((f) => f.machine || f.fileName).join(", ")} are added together: counts add up, rates are weighted by sessions, and each category shows the highest stage. The files cover the same days, so they can't be split by day.</li>}
          <li>Model behaviour: model loyalist when one model or fewer than 15% of sessions switch; model explorer when 40% or more switch or 6+ models are used; otherwise Mixed. None of these is better; they suit different work.</li>
          <li>Edits right first time = edit turns needing no retry or self-correction, divided by all edit turns.</li>
          <li>Kept from the file: stages, evidence lines, tips and counts. Dropped: prompts, file paths, repo names, timings per tool.</li>
        </ul>
      </HowCalculated>
    </section>
  );
}

// ---------- Team panel on the board ----------
export function TeamFluencyPanel({ records, floor }: { records: Response[]; floor: number }) {
  const withFile = records.filter((r) => fluencyOf(r)?.categories?.length);
  const share = `${withFile.length} of ${records.length}`;
  if (withFile.length < Math.max(1, floor)) {
    return (
      <section aria-labelledby="tflu-h" className="rounded-lg border bg-card p-4">
        <h2 id="tflu-h" className="mb-1 font-semibold">From AI Fluency files</h2>
        <p className="text-sm text-muted-foreground">{share} people attached a file. {withFile.length === 0 ? "Attach one on the Self-assessment to see this view." : `This view appears from ${floor} files, the smallest group set for this Circle.`}</p>
      </section>
    );
  }
  const styles = (["Model loyalist", "Mixed", "Model explorer"] as ModelStyle[]).map((st) => ({ st, n: withFile.filter((r) => fluencyOf(r)?.signals?.modelStyle === st).length }));
  const sig = withFile.map((r) => fluencyOf(r)?.signals ?? {});
  const worked = sig.reduce((a, s) => a + (s.reposWorked ?? 0), 0);
  const customized = sig.reduce((a, s) => a + (s.reposCustomized ?? 0), 0);
  const usingMcp = sig.filter((s) => (s.mcpCalls ?? 0) > 0).length;
  const usingSkills = sig.filter((s) => (s.skillCalls ?? 0) > 0).length;
  const delegating = sig.filter((s) => (s.delegationSessions ?? 0) > 0).length;
  return (
    <section aria-labelledby="tflu-h" className="rounded-lg border bg-card p-4">
      <h2 id="tflu-h" className="mb-1 font-semibold">From AI Fluency files</h2>
      <p className="mb-3 text-xs text-muted-foreground">{share} people attached a file.</p>
      <ul className="space-y-3">
        {FLUENCY_QS.map((q) => {
          const counts = [1, 2, 3, 4].map((st) => withFile.filter((r) => fileStage(fluencyOf(r), q.id) === st).length);
          const total = counts.reduce((a, b) => a + b, 0) || 1;
          return (
            <li key={q.id}>
              <div className="mb-1 flex justify-between text-sm"><span>{q.prompt}</span><span className="sr-only">{STAGE_LABELS.map((s, i) => `${s} ${counts[i]}`).join(", ")}</span></div>
              <div className="flex h-3 overflow-hidden rounded" aria-hidden="true">
                {counts.map((c, i) => c > 0 && <div key={i} className={STAGE_TONE[i]} style={{ width: `${(c / total) * 100}%` }} />)}
              </div>
            </li>
          );
        })}
      </ul>
      <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-md border p-2"><dt className="text-xs text-muted-foreground">Model behaviour</dt><dd>{styles.map((x) => `${x.st} ${x.n}`).join(" · ")}</dd></div>
        <div className="rounded-md border p-2"><dt className="text-xs text-muted-foreground">Repos with instructions</dt><dd className="tabular-nums">{worked ? `${customized} of ${worked}` : "–"}</dd></div>
        <div className="rounded-md border p-2"><dt className="text-xs text-muted-foreground">People using MCP / skills</dt><dd className="tabular-nums">{usingMcp} / {usingSkills}</dd></div>
        <div className="rounded-md border p-2"><dt className="text-xs text-muted-foreground">People delegating to sub-agents</dt><dd className="tabular-nums">{delegating}</dd></div>
      </dl>
      <HowCalculated>
        <ul className="space-y-1.5">
          <li>Counts people per stage as scored by the extension, only for those who attached a file. People without a file are not counted as low.</li>
          <li>Repos with instructions adds up each person's "x of y repos"; the same repo can be counted by two people.</li>
          <li>The file covers the last 30 days on one machine. A light month or work on another machine shows up as lower stages; read it next to the work-context panel.</li>
        </ul>
      </HowCalculated>
    </section>
  );
}
