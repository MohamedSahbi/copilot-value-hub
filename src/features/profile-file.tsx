// "Before you download": the developer sees everything their file holds (ADR-0018), with the
// Circle and view they are sharing with, and can add context notes where they think the data is wrong.
import { useState } from "react";
import { Download, FileText, MessageSquareText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { MAX_CHECKS } from "@/data/schemas";
import { isSample } from "@/data/demo";
import { PHASE_NAMES } from "@/data/phases";
import { QUADRANTS, sharedResultOf } from "@/data/self-check";
import { MIN_SHARED } from "@/data/shared-results";
import { readableDay } from "@/features/me-board";
import { Textarea } from "@/components/ui/textarea";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { NOTE_ABOUT, NOTE_MAX, type CircleSnapshot, type ContextNote, type HubSettings, type NoteAbout, type Response } from "@/data/assessment";
import { VISIBILITY_OPTIONS, smallTeamText } from "@/data/circle";
import { profileFile } from "@/data/files";
import { download, slug } from "@/features/util";
import { track } from "@/lib/stats";
import { ownChecks, ownFluency, ownGoal, useHub } from "@/features/hub-context";

export function circleOf(settings: HubSettings): CircleSnapshot | undefined {
  return settings.circleName ? { name: settings.circleName, visibility: settings.visibility, minTeam: settings.minTeam } : undefined;
}

export function profileFileName(r: Response): string {
  return `profile-${slug(r.handle || r.name || "anonymous")}-${r.submittedAt.slice(0, 10)}.json`;
}

/** The note about one subject, shown next to the numbers it explains (ADR-0018). */
export function NoteCallout({ r, about }: { r: Response; about: NoteAbout }) {
  const note = r.notes?.find((n) => n.about === about);
  if (!note) return null;
  return (
    <div className="flex gap-2 rounded-md border border-sky-700 p-2 text-sm">
      <MessageSquareText className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <p><span className="font-medium">Context note from {r.name || "this person"}:</span> <span className="whitespace-pre-wrap">{note.text}</span></p>
    </div>
  );
}

export function ProfileFileDialog({ r, settings, canEdit, onUpdate }: { r: Response; settings: HubSettings; canEdit: boolean; onUpdate: (r: Response) => void }) {
  const [open, setOpen] = useState(false);
  // Sharing your result with your lead is asked each time the dialog opens: never ticked for you (spec section 7, B3c).
  const [shareResult, setShareResult] = useState(false);
  const openChange = (o: boolean) => { if (o) setShareResult(false); setOpen(o); };
  const [notes, setNotes] = useState<Record<NoteAbout, string>>(() => Object.fromEntries(NOTE_ABOUT.map((n) => [n.value, r.notes?.find((x) => x.about === n.value)?.text ?? ""])) as Record<NoteAbout, string>);
  // A lead downloading a member's file keeps what that member agreed to, not the lead's current settings.
  const circle = canEdit ? circleOf(settings) : r.sharedWith ?? circleOf(settings);
  const cleaned: ContextNote[] = NOTE_ABOUT.flatMap((n) => (notes[n.value].trim() ? [{ about: n.value, text: notes[n.value].trim().slice(0, NOTE_MAX) }] : []));
  // Your own file keeps every result you have on "Where am I with AI?", also those answered in this tab (B1).
  // Someone else's file never carries their results out of this page: they are for that person's own view (spec section 7).
  const { state, ownIds, myChecks, myGoal, myFluency } = useHub();
  const [keepChecks, setKeepChecks] = useState(true);
  // The demo's sample profile keeps only its own invented results, never yours (PR #52 review round 2).
  const checks = !canEdit ? [] : isSample(r) ? r.checks ?? [] : ownChecks(state.records, ownIds, [...(r.checks ?? []), ...myChecks]).slice(-MAX_CHECKS);
  // Your phase goal goes in your own file only, like your results (D-10).
  const goal = !canEdit ? undefined : isSample(r) ? r.phaseGoal : ownGoal(state.records, ownIds, myGoal);
  // AI Fluency files loaded on "Where am I with AI?" join your own file, like one attached in the self-assessment.
  const fluency = canEdit && !isSample(r) && state.settings.enabled.fluency && myFluency.length ? ownFluency([r], new Set([r.id]), myFluency) : r.fluency;
  // Your latest result as your lead would see it: the result's name and Fluency stage only (B3c).
  const shareable = canEdit ? sharedResultOf(checks) : undefined;
  const next: Response = {
    ...r, ...(canEdit ? { notes: cleaned.length ? cleaned : undefined, sharedResult: shareResult ? shareable : undefined } : {}),
    checks: checks.length ? checks : undefined, phaseGoal: goal, fluency,
  };
  // Unticked, the copy you send holds neither your results nor your goal (D-10: never shown to your lead).
  const file = profileFile(keepChecks ? next : { ...next, checks: undefined, phaseGoal: undefined }, circle);
  const view = circle ? VISIBILITY_OPTIONS.find((o) => o.value === circle.visibility)?.label : undefined;
  const ticks = Object.keys(r.tipMarks ?? {}).length;

  const save = () => {
    if (canEdit) onUpdate(next);
    download(profileFileName(next), JSON.stringify(file, null, 2), "application/json");
    track("profile-file-downloaded");
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={openChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm"><Download aria-hidden="true" />Download profile file</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>What your profile file holds</DialogTitle>
          <DialogDescription>Check everything before you send it. Nothing leaves this browser until you send the file yourself.</DialogDescription>
        </DialogHeader>
        <section aria-labelledby="pf-circle" className="rounded-md bg-muted p-3 text-sm">
          <h3 id="pf-circle" className="font-medium">Who you share it with</h3>
          {circle ? (
            <p>Circle <span className="font-medium">{circle.name}</span>, view: {view}. {circle.visibility === "team" ? smallTeamText(circle.minTeam) : "Your lead sees your name and answers."} This is saved in the file, so your lead can see what you agreed to.</p>
          ) : <p>No Circle is set up on this page, so the file says nothing about who it is for.</p>}
        </section>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-muted-foreground">Name</dt><dd>{r.name || "None (left blank)"}</dd>
          <dt className="text-muted-foreground">GitHub handle</dt><dd>{r.handle || "None"}</dd>
          <dt className="text-muted-foreground">Role, team</dt><dd>{r.role} · {r.team} · {r.department}</dd>
          <dt className="text-muted-foreground">Answers</dt><dd>{Object.keys(r.answers).length}, including any comments you wrote</dd>
          <dt className="text-muted-foreground">AI Fluency</dt><dd>{fluency?.length ? `${fluency.length} file${fluency.length > 1 ? "s" : ""}: ${fluency.map((f) => f.machine || f.fileName).join(", ")} (can't be edited; your lead sees it if you send the file)` : "Not attached"}</dd>
          {canEdit && goal && <><dt className="text-muted-foreground">Phase goal</dt><dd>{goal.phase} {PHASE_NAMES[goal.phase]}, set on {readableDay(goal.set)}, {keepChecks ? "kept in this file for your next visit" : "left out of this copy"}</dd></>}
          {canEdit && <><dt className="text-muted-foreground">Where am I with AI?</dt><dd>{checks.length ? `${checks.length} result${checks.length > 1 ? "s" : ""} with your answers, ${keepChecks ? "kept in this file for your next visit" : "left out of this copy"}` : "No results"}</dd></>}
          <dt className="text-muted-foreground">Tip ticks</dt><dd>{ticks ? `${ticks}, for you only: they are left out when your lead saves a team pack` : "None"}</dd>
        </dl>
        {canEdit && (checks.length > 0 || !!goal) && (
          <div className="space-y-1 text-sm">
            <Label className="flex items-start gap-2 font-normal">
              <Checkbox checked={keepChecks} onCheckedChange={(c) => setKeepChecks(c === true)} className="mt-0.5" />
              <span>Keep my results and phase goal from "Where am I with AI?" in this file</span>
            </Label>
            <p className="pl-6 text-xs text-muted-foreground">They hold your answers and your goal. The app doesn't show them to your lead and team packs leave them out, but anyone you send the file to can read it. Untick for a copy you send.</p>
          </div>
        )}
        {shareable && (
          <div className="space-y-1 text-sm" data-testid="share-result">
            <Label className="flex items-start gap-2 font-normal">
              <Checkbox checked={shareResult} onCheckedChange={(c) => setShareResult(c === true)} className="mt-0.5" />
              <span><span className="font-medium">Share my latest result with my lead:</span> {QUADRANTS[shareable.quadrant].name}{shareable.stage ? `, Fluency stage ${shareable.stage}` : ""} ({readableDay(shareable.date)})</span>
            </Label>
            <p className="pl-6 text-xs text-muted-foreground">
              Only these words go, also into your lead's team pack, even in a copy without your results. Not your answers, not your phase goal. On the team board your lead sees how many people in your team share each result, never who, and only once {Math.max(circle?.minTeam ?? 1, MIN_SHARED)} or more have shared. Asked each time you download: leave it unticked to stop sharing.
            </p>
          </div>
        )}
        {canEdit && (
          <fieldset className="space-y-3">
            <legend className="text-sm font-medium">Context notes (optional)</legend>
            <p className="text-xs text-muted-foreground">If you think a number is wrong, say why: for example, you work on two laptops, or you were on leave. Your lead sees the note next to the numbers.</p>
            {NOTE_ABOUT.map((n) => (
              <div key={n.value} className="grid gap-1">
                <Label htmlFor={`note-${n.value}`}>{n.label}</Label>
                <Textarea id={`note-${n.value}`} rows={2} maxLength={NOTE_MAX} value={notes[n.value]} onChange={(e) => setNotes((cur) => ({ ...cur, [n.value]: e.target.value }))} />
              </div>
            ))}
          </fieldset>
        )}
        <Collapsible>
          <CollapsibleTrigger asChild>
            <Button variant="ghost" size="sm" className="-ml-2 gap-1.5"><FileText aria-hidden="true" />Show the whole file</Button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <pre tabIndex={0} aria-label="The whole profile file" className="max-h-72 overflow-auto rounded-md border p-2 text-xs">{JSON.stringify(file, null, 2)}</pre>
          </CollapsibleContent>
        </Collapsible>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={save}><Download aria-hidden="true" />Download</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
