import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Eye, FileUp, Star, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn, jumpTo } from "@/lib/utils";
import {
  AGREE, ENVIRONMENTS, QUESTION_BANK_VERSION, ROLES, SECTIONS, SENIORITY, cleanAnswers, enabledPillars, questionsFor, shownFor,
  type Answers, type FluencySummary, type HubSettings, type Question, type Response, type Role,
} from "@/data/assessment";
import { audienceText } from "@/data/circle";
import { MAX_FILE_MB, tooBig } from "@/data/usage";
import { emailKey } from "@/data/matching";
import { mergeFluency, readTextFile, sameExport, stageAnswers } from "@/data/fluency";
import { MAX_MACHINES } from "@/data/schemas";
import { FluencyCommandTip, FluencyFileSummary } from "@/features/fluency-view";
import { FileButton } from "@/features/shared";
import { readSavedHandle, saveHandle } from "@/lib/device";
import { track } from "@/lib/stats";
import { showPendingAnchor } from "@/lib/anchor";

/** The id of a section's fieldset, used by the section list. */
const sectionId = (section: string) => `sec-${section.replace(/\W+/g, "-")}`;
const HANDLE_RE = /^[A-Za-z0-9](?:[A-Za-z0-9_-]{0,38})$/;

/** One AI Fluency export per machine (ADR-0005). The developer can leave Fluency out, but not edit it. */
function FluencyAttach({ value, onChange, onStages, onClearStages }: {
  value: FluencySummary[]; onChange: (v: FluencySummary[]) => void; onStages: (a: Record<string, string>) => void; onClearStages: (qids: string[]) => void;
}) {
  // Stages the last removed file filled in: they stay as answers unless the developer clears them (PR #19 re-review).
  const [leftStages, setLeftStages] = useState<string[]>([]);
  const remove = (i: number) => {
    const rest = value.filter((_, k) => k !== i);
    onChange(rest);
    if (rest.length) onStages(stageAnswers(mergeFluency(rest)));
    else setLeftStages(Object.keys(stageAnswers(mergeFluency(value))));
  };
  const onFile = async (file: File) => {
    if (tooBig(file)) { toast.error(`${file.name} is larger than ${MAX_FILE_MB} MB. A Fluency export is much smaller: check that you picked the right file.`); return; }
    try {
      // The reader (and zod) loads only when someone attaches a file.
      const { extractFluency } = await import("@/data/files");
      const summary = extractFluency(JSON.parse(await readTextFile(file)), file.name);
      if (!summary.categories?.length && !summary.values?.length) { toast.error("No fluency scores found in this file. Use the command above to create it."); return; }
      if (value.some((f) => sameExport(f, summary))) { toast.error(`${file.name} is already attached. Attach the file from another machine instead.`); return; }
      if (value.length >= MAX_MACHINES) { toast.error(`Up to ${MAX_MACHINES} files, one per machine.`); return; }
      const next = [...value, summary];
      onChange(next);
      onStages(stageAnswers(mergeFluency(next)));
      setLeftStages([]);
      track("fluency-attached");
      toast.success(summary.categories?.length
        ? `Read ${summary.categories.length} categories from ${file.name}. Ratings below are pre-filled; change any you disagree with.`
        : `Kept ${summary.values?.length ?? 0} values from ${file.name}`);
    } catch {
      toast.error("This file could not be read as JSON.");
    }
  };
  const setMachine = (i: number, machine: string) => onChange(value.map((f, k) => (k === i ? { ...f, machine: machine.slice(0, 40) || undefined } : f)));
  return (
    <div className="space-y-3 rounded-md border border-dashed p-3">
      {value.map((f, i) => (
        <div key={`${f.fileName}-${i}`} className="space-y-2 border-b pb-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div className="grid gap-1">
              <p className="text-sm font-medium">{f.fileName}</p>
              <Label htmlFor={`machine-${i}`} className="text-xs text-muted-foreground">Which machine? (optional)</Label>
              <Input id={`machine-${i}`} value={f.machine ?? ""} maxLength={40} placeholder="Work laptop" className="h-8 w-56" onChange={(e) => setMachine(i, e.target.value)} />
            </div>
            <Button type="button" variant="ghost" size="sm" onClick={() => remove(i)}><X aria-hidden="true" />Remove<span className="sr-only"> {f.fileName}</span></Button>
          </div>
          <FluencyFileSummary f={f} />
        </div>
      ))}
      {value.length > 1 && <p className="text-xs text-muted-foreground">Your {value.length} files are added together: counts add up, and each category shows your highest stage.</p>}
      <div className="flex flex-wrap items-center gap-3">
        <FileButton label={value.length ? "Add a file from another machine" : "Attach AI Fluency file (optional)"} accept=".json,application/json" variant="outline" icon={FileUp} onFiles={(f) => void onFile(f[0])} />
        <span className="text-xs text-muted-foreground">One file per machine. Kept: stages, tips and counts. Dropped: prompts, paths, repo names.</span>
      </div>
      {!value.length && leftStages.length > 0 && (
        <div role="status" className="flex flex-wrap items-center gap-2 rounded-md bg-muted p-2 text-sm">
          <span>The file is removed. The stages it filled in below stay as your answers: change any you disagree with, or clear them.</span>
          <Button type="button" variant="outline" size="sm" onClick={() => { onClearStages(leftStages); setLeftStages([]); }}>Clear those stages</Button>
        </div>
      )}
      {!value.length && <FluencyCommandTip />}
    </div>
  );
}

function QuestionInput({ q, value, onChange }: { q: Question; value: string | string[] | undefined; onChange: (v: string | string[]) => void }) {
  const id = `q-${q.id}`;
  if (q.kind === "number") {
    return (
      <Input id={id} type="number" inputMode="decimal" min={q.min} max={q.max} step={1} className="w-28" aria-labelledby={`${id}-label`} aria-describedby={`${id}-hint`}
        value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)} />
    );
  }
  if (q.kind === "text") {
    return <Textarea id={id} aria-labelledby={`${id}-label`} value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)} rows={2} />;
  }
  if (q.kind === "stars") {
    const n = Number(value ?? 0);
    return (
      <div role="radiogroup" aria-labelledby={`${id}-label`} className="flex gap-1">
        {[1, 2, 3, 4, 5].map((i) => (
          <button key={i} type="button" role="radio" aria-checked={n === i} aria-label={`${i} of 5 stars`}
            className="rounded p-1 focus-visible:outline-2 focus-visible:outline-ring" onClick={() => onChange(String(i))}>
            <Star className={cn("size-7", i <= n ? "fill-amber-500 text-amber-700" : "text-muted-foreground")} aria-hidden="true" />
          </button>
        ))}
      </div>
    );
  }
  if (q.kind === "scale") {
    return (
      <RadioGroup value={(value as string) ?? ""} onValueChange={onChange} aria-labelledby={`${id}-label`} className="grid grid-cols-5 gap-1">
        {AGREE.map((label, i) => (
          <Label key={label} htmlFor={`${id}-${i}`} className="flex cursor-pointer flex-col items-center gap-1.5 rounded-md border p-2 text-center text-xs font-normal has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-muted">
            <RadioGroupItem id={`${id}-${i}`} value={String(i + 1)} />{label}
          </Label>
        ))}
      </RadioGroup>
    );
  }
  if (q.kind === "multi") {
    const list = Array.isArray(value) ? value : [];
    return (
      <div role="group" aria-labelledby={`${id}-label`} className="grid gap-2 sm:grid-cols-2">
        {q.options!.map((o) => (
          <Label key={o.value} className="flex cursor-pointer items-center gap-2 rounded-md border p-2 font-normal has-[[data-state=checked]]:border-primary">
            <Checkbox checked={list.includes(o.value)} disabled={!list.includes(o.value) && !!q.maxPick && list.length >= q.maxPick}
              onCheckedChange={(c) => onChange(c ? [...list, o.value] : list.filter((x) => x !== o.value))} />
            {o.label}
          </Label>
        ))}
      </div>
    );
  }
  return (
    <RadioGroup value={(value as string) ?? ""} onValueChange={onChange} aria-labelledby={`${id}-label`} className={cn("grid gap-2", q.section === "AI fluency" ? "sm:grid-cols-4" : "sm:grid-cols-2")}>
      {q.options!.map((o) => (
        <Label key={o.value} htmlFor={`${id}-${o.value}`} className="flex cursor-pointer items-start gap-2 rounded-md border p-2 font-normal has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-muted">
          <RadioGroupItem id={`${id}-${o.value}`} value={o.value} className="mt-0.5" />
          <span><span className="block text-sm">{o.label}</span>{o.hint && <span className="block text-xs text-muted-foreground">{o.hint}</span>}</span>
        </Label>
      ))}
    </RadioGroup>
  );
}

/** `start`: what you already gave on "Where am I with AI?" (your profile's name, handle, email and team, your AI Fluency
 * files), so you don't type it again (Mohamed, 9 Dec). The Fluency files fill in the Fluency stages. */
export function Assessment({ records, settings, onSubmit, start }: {
  records: Response[]; settings: HubSettings; onSubmit: (r: Response) => boolean;
  start?: { name?: string; handle?: string; email?: string; team?: string; fluency?: readonly FluencySummary[] };
}) {
  const [profile, setProfile] = useState(() => ({
    name: start?.name ?? "", handle: start?.handle || readSavedHandle(), email: start?.email ?? "", role: "" as Role | "", department: "",
    team: start?.team || settings.circleTeam, seniority: "", environment: "",
  }));
  const startFluency = settings.enabled.fluency ? [...(start?.fluency ?? [])] : [];
  const [answers, setAnswers] = useState<Answers>(() => (startFluency.length ? stageAnswers(mergeFluency(startFluency)) : {}));
  const [fluency, setFluency] = useState<FluencySummary[]>(startFluency);
  // A section link opened in a new tab: scroll to it once the form is drawn.
  useEffect(() => { showPendingAnchor((id) => id.startsWith("sec-")); }, []);
  const pillars = enabledPillars(settings);
  const qs = questionsFor(profile.role || "Developer", pillars, settings.mindsetQuestions);
  const sections = SECTIONS.filter((s) => qs.some((q) => q.section === s));
  const handleOk = profile.handle.trim() === "" || HANDLE_RE.test(profile.handle.trim());
  const required = qs.filter((q) => !q.optional);
  const answered = required.filter((q) => { const v = answers[q.id]; return Array.isArray(v) ? q.kind === "multi" : !!v; }).length;
  const emailOk = profile.email.trim() === "" || emailKey(profile.email) !== "";
  const profileOk = !!profile.role && profile.department.trim() !== "" && profile.team.trim() !== "" && handleOk && emailOk;
  const departments = [...new Set(records.map((r) => r.department))];
  const teams = [...new Set(records.map((r) => r.team))];
  const set = (k: keyof typeof profile, v: string) => setProfile((p) => ({ ...p, [k]: v }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileOk) return;
    const r: Response = {
      id: `r-${Date.now().toString(36)}`, submittedAt: new Date().toISOString(), name: profile.name.trim(),
      handle: profile.handle.trim() || undefined, email: emailKey(profile.email) || undefined, fluency: settings.enabled.fluency && fluency.length ? fluency : undefined,
      role: profile.role as Role, department: profile.department.trim(), team: profile.team.trim(),
      seniority: profile.seniority, environment: profile.environment, answers: cleanAnswers(answers), bank: QUESTION_BANK_VERSION,
    };
    saveHandle(profile.handle.trim());
    if (onSubmit(r)) { setAnswers({}); setFluency([]); }
  };

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[14rem_minmax(0,1fr)]">
      <nav aria-label="Assessment sections" className="lg:sticky lg:top-20 lg:self-start">
        <p className="mb-2 text-sm font-medium tabular-nums">{answered} / {required.length} answered</p>
        <div className="mb-4 h-2 rounded bg-muted"><div className="h-2 rounded bg-primary" style={{ width: `${(answered / required.length) * 100}%` }} /></div>
        <ol className="space-y-1 text-sm">
          <li><a href="#sec-about" onClick={jumpTo("sec-about")} className="block rounded px-2 py-1 hover:bg-muted">About you</a></li>
          {sections.map((s) => {
            const sq = qs.filter((q) => q.section === s && !q.optional);
            const done = sq.length > 0 && sq.every((q) => answers[q.id] !== undefined && answers[q.id] !== "");
            return <li key={s}><a href={`#${sectionId(s)}`} onClick={jumpTo(sectionId(s))} className="flex items-center justify-between rounded px-2 py-1 hover:bg-muted">{s}{done && <span className="text-xs text-green-800 dark:text-green-300">Done</span>}</a></li>;
          })}
        </ol>
      </nav>
      <div className="min-w-0 space-y-8">
        <section aria-labelledby="who-sees-h" className="flex gap-3 rounded-lg border bg-muted p-4 text-sm">
          <Eye className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <div className="max-w-prose space-y-1">
            <h2 id="who-sees-h" className="font-semibold">Who sees your answers</h2>
            <p>{audienceText(settings.circleName, settings.visibility, settings.minTeam, settings.costs)}</p>
          </div>
        </section>
        <fieldset id="sec-about" tabIndex={-1} className="scroll-mt-20 outline-none grid gap-4 rounded-lg border bg-card p-4 sm:grid-cols-2">
          <legend className="px-1 font-semibold">About you</legend>
          <div className="grid gap-1.5"><Label htmlFor="p-name">Name (optional)</Label><Input id="p-name" value={profile.name} onChange={(e) => set("name", e.target.value)} /></div>
          <div className="grid gap-1.5"><Label htmlFor="p-handle">GitHub handle</Label>
            <Input id="p-handle" value={profile.handle} onChange={(e) => set("handle", e.target.value)} aria-invalid={!handleOk} aria-describedby="p-handle-help" autoComplete="username" />
            <p id="p-handle-help" className={cn("text-xs", handleOk ? "text-muted-foreground" : "text-red-800 dark:text-red-300")}>{handleOk ? "Links your answers to usage metrics" : "Letters, numbers, - and _ only"}</p></div>
          <div className="grid gap-1.5"><Label htmlFor="p-email">Work email (optional)</Label>
            <Input id="p-email" type="email" value={profile.email} onChange={(e) => set("email", e.target.value)} aria-invalid={!emailOk} aria-describedby="p-email-help" autoComplete="email" spellCheck={false} />
            <p id="p-email-help" className={cn("text-xs", emailOk ? "text-muted-foreground" : "text-red-800 dark:text-red-300")}>{emailOk ? "Links your answers to other AI tools that name people by email. It is saved in your profile file, not in this browser." : "That isn't an email address, for example name@example.com"}</p></div>
          <div className="grid gap-1.5"><Label htmlFor="p-role">Role *</Label>
            <Select value={profile.role} onValueChange={(v) => set("role", v)}><SelectTrigger id="p-role" className="w-full"><SelectValue placeholder="Choose role" /></SelectTrigger>
              <SelectContent>{ROLES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select></div>
          <div className="grid gap-1.5"><Label htmlFor="p-dept">Department *</Label><Input id="p-dept" list="dl-dept" value={profile.department} onChange={(e) => set("department", e.target.value)} /><datalist id="dl-dept">{departments.map((d) => <option key={d} value={d} />)}</datalist></div>
          <div className="grid gap-1.5"><Label htmlFor="p-team">Team *</Label><Input id="p-team" list="dl-team" value={profile.team} onChange={(e) => set("team", e.target.value)} /><datalist id="dl-team">{teams.map((d) => <option key={d} value={d} />)}</datalist></div>
          <div className="grid gap-1.5"><Label htmlFor="p-sen">Seniority</Label>
            <Select value={profile.seniority} onValueChange={(v) => set("seniority", v)}><SelectTrigger id="p-sen" className="w-full"><SelectValue placeholder="Choose" /></SelectTrigger>
              <SelectContent>{SENIORITY.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select></div>
          <div className="grid gap-1.5"><Label htmlFor="p-env">Main environment</Label>
            <Select value={profile.environment} onValueChange={(v) => set("environment", v)}><SelectTrigger id="p-env" className="w-full"><SelectValue placeholder="Choose" /></SelectTrigger>
              <SelectContent>{ENVIRONMENTS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select></div>
        </fieldset>
        {sections.map((s) => {
          const sq = qs.filter((q) => q.section === s);
          return (
            <fieldset key={s} id={sectionId(s)} tabIndex={-1} className="scroll-mt-20 outline-none space-y-5 rounded-lg border bg-card p-4">
              <legend className="px-1 font-semibold">{s}</legend>
              {s === "AI fluency" && <p className="text-sm text-muted-foreground">Rate yourself per category, or attach your AI Fluency file to pre-fill the same four stages.</p>}
              {s === "AI fluency" && <FluencyAttach value={fluency} onChange={setFluency} onStages={(st) => setAnswers((a) => ({ ...a, ...st, f7: a.f7 ?? "regular" }))}
                onClearStages={(qids) => setAnswers((a) => Object.fromEntries(Object.entries(a).filter(([k]) => !qids.includes(k))))} />}
              {sq.filter((q) => shownFor(q, answers)).map((q) => (
                <div key={q.id} className={cn("space-y-2", q.when && "ml-4 border-l pl-4")}>
                  <p id={`q-${q.id}-label`} className="text-sm font-medium">{q.prompt}{q.optional && <span className="font-normal text-muted-foreground"> (optional)</span>}</p>
                  <QuestionInput q={q} value={answers[q.id]} onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))} />
                  {q.kind === "number" && <p id={`q-${q.id}-hint`} className="text-xs text-muted-foreground">{`Between ${q.min} and ${q.max}. Leave it empty if you're not sure; the range then counts 8 to 12 hours.`}</p>}
                </div>
              ))}
            </fieldset>
          );
        })}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={!profileOk} aria-describedby="submit-help">Submit and see my profile</Button>
          {!profileOk && <p id="submit-help" className="text-sm text-muted-foreground">Role, department and team are required{handleOk ? "" : ", and the GitHub handle needs fixing"}{emailOk ? "" : ", and the work email needs fixing"}.</p>}
        </div>
      </div>
    </form>
  );
}

