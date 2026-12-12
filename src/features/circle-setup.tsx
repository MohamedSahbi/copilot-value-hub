import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Copy, HeartHandshake } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useConfirm, type ConfirmOptions } from "@/hooks/use-confirm";
import type { CircleSnapshot, HubSettings } from "@/data/assessment";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CIRCLE_NAME_MAX, COACHING_NOTE, VISIBILITY_OPTIONS, cleanCircleName, inviteLink, isVisibility, smallTeamText, type Visibility } from "@/data/circle";
import { MEMBERS_MAX, cleanHandle, cleanMembers, leadInList, membersText, rejectedMembers } from "@/data/roster";
import { FLOOR_OPTIONS, agreedAbove, agreedFloor, floorLabel, isFloor, settingFloor, settingLabel, smallTeamsHow, type Floor } from "@/data/floors";
import { HowCalculated } from "@/features/shared";
import { track } from "@/lib/stats";
import { readSavedHandle, rememberLeadHandle } from "@/lib/device";

/** The confirm shown when the view changes after people shared their profiles: no hidden switch (ADR-0010). */
export function switchViewText(from: Visibility, to: Visibility, n: number): ConfirmOptions {
  const label = (v: Visibility) => VISIBILITY_OPTIONS.find((o) => o.value === v)?.label.toLowerCase();
  return {
    title: `Switch to ${label(to)}?`,
    description: `${n} ${n === 1 ? "person" : "people"} shared their profile expecting ${label(from)}. Tell your Circle before you switch, and send them the new invite link.`,
    confirmLabel: "Switch",
  };
}

function FloorSelect({ id, label, hint, value, onChange }: { id: string; label: string; hint: string; value: Floor; onChange: (f: Floor) => void }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id} className="text-sm font-medium">{label}</Label>
      <Select value={String(value)} onValueChange={(v) => { const n = Number(v); if (isFloor(n)) onChange(n); }}>
        <SelectTrigger id={id} className="w-full sm:w-80" aria-describedby={`${id}-hint`}><SelectValue /></SelectTrigger>
        <SelectContent>
          {FLOOR_OPTIONS.map((f) => <SelectItem key={f} value={String(f)}>{floorLabel(f)}</SelectItem>)}
        </SelectContent>
      </Select>
      <p id={`${id}-hint`} className="text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

/** The lead and their direct reports (ADR-0033). The list is never in the invite and not remembered by this browser. */
function LeadAndReports({ settings, onChange, onStatus }: { settings: HubSettings; onChange: (s: HubSettings) => boolean; onStatus: (s: string) => void }) {
  const [lead, setLead] = useState(settings.lead);
  const leadOk = !lead.trim() || cleanHandle(lead) !== "";
  // The handle saved on this device (on Where am I with AI?), offered when the lead field is empty (PR #20 review).
  const saved = cleanHandle(readSavedHandle());
  const useSaved = () => { setLead(saved); if (onChange({ ...settings, lead: saved })) onStatus(`Lead set to ${saved}.`); };
  const saveLead = () => {
    if (!leadOk) return;
    const h = cleanHandle(lead);
    setLead(h);
    rememberLeadHandle(h);
    if (h !== settings.lead && onChange({ ...settings, lead: h })) onStatus(h ? `Lead set to ${h}.` : "Lead removed.");
  };
  const joined = membersText(settings.members);
  const [text, setText] = useState(joined);
  // A team pack or "Add to Circle" can change the list: show the new one.
  const [shown, setShown] = useState(joined);
  if (shown !== joined) { setShown(joined); setText(joined); }
  const bad = rejectedMembers(text);
  const tooMany = cleanMembers(text, Infinity).length > MEMBERS_MAX;
  const saveMembers = () => {
    const list = cleanMembers(text);
    const listText = membersText(list);
    // Keep what was typed while some of it isn't a handle or an email, so the lead sees what was left out.
    setShown(listText);
    if (bad.length === 0) setText(listText);
    if (listText !== joined && onChange({ ...settings, members: list })) onStatus(`${list.length} direct ${list.length === 1 ? "report" : "reports"} in your Circle.`);
  };
  return (
    <section aria-labelledby="reports-h" className="space-y-3 rounded-lg border bg-card p-4">
      <h2 id="reports-h" className="font-semibold">You and your direct reports</h2>
      <p className="max-w-prose text-sm text-muted-foreground">Optional. With a list, Files & data says how many of your reports shared and who you're still waiting for. The list is never in the invite link. This browser forgets it when you refresh: download your team pack (Files & data) to keep it.</p>
      <div className="grid gap-1.5">
        <Label htmlFor="circle-lead">You (the lead)</Label>
        <Input id="circle-lead" value={lead} placeholder="Your GitHub handle" autoComplete="off" spellCheck={false}
          aria-invalid={!leadOk} aria-describedby="circle-lead-hint" onChange={(e) => setLead(e.target.value)} onBlur={saveLead} />
        {!lead.trim() && saved && <Button type="button" variant="outline" size="sm" className="w-fit" onClick={useSaved}>Use {saved}, the handle saved on this device</Button>}
        <p id="circle-lead-hint" className={leadOk ? "text-xs text-muted-foreground" : "text-xs text-destructive"}>{leadOk ? "Your profile gets a Lead tag." : "That isn't a GitHub handle: letters, digits, - and _ only."}</p>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="circle-members">Your direct reports</Label>
        <Textarea id="circle-members" value={text} rows={4} placeholder={"One person per line: GitHub handle, work email, or both"} spellCheck={false}
          aria-invalid={bad.length > 0} aria-describedby="circle-members-hint" onChange={(e) => setText(e.target.value)} onBlur={saveMembers} />
        <p id="circle-members-hint" className={bad.length ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
          {bad.length ? `Not GitHub handles or work emails, left out: ${bad.slice(0, 5).join(", ")}${bad.length > 5 ? "…" : ""}.` : `Up to ${MEMBERS_MAX}, one person per line. Add a work email after the handle (for example "ana-dev ana@example.com") so files from tools that name people by email match too.`}
          {tooMany && ` Only the first ${MEMBERS_MAX} are kept.`}
          {leadInList(settings) && " Your own handle is on the list: it counts as Lead, not as a report."}
        </p>
      </div>
      <div className="flex items-start gap-3">
        <Switch id="circle-count-lead" checked={settings.countLead} aria-describedby="circle-count-lead-hint"
          onCheckedChange={(c) => { if (onChange({ ...settings, countLead: c })) onStatus(c ? "Your answers count in the team average." : "Your answers are left out of the team average."); }} />
        <div className="grid gap-0.5">
          <Label htmlFor="circle-count-lead">Count my own answers in the team average</Label>
          <p id="circle-count-lead-hint" className="text-xs text-muted-foreground">When off, your profile stays in Files & data, but doesn't count on the boards.{!settings.lead && " Add your handle above first."}</p>
        </div>
      </div>
    </section>
  );
}

/** "Set up a Circle" (B5c, Settings first card): name, team, the open visibility choice (ADR-0010) and the invite link (ADR-0008); then the reports and privacy cards. */
/** `profileCount`: profiles people have shared (not the sample). Switching the view after that needs a confirm (ADR-0010). */
/** `records`: the loaded profiles, to tell the lead when people agreed to a higher number than the setting. */
/** `children`: more settings for the "Privacy and costs" card (the cost switch). */
export function CircleSetup({ settings, profileCount, records = [], onChange, onStatus, children }: {
  settings: HubSettings; profileCount: number; records?: { team: string; sharedWith?: CircleSnapshot }[]; onChange: (s: HubSettings) => boolean; onStatus: (s: string) => void; children?: ReactNode;
}) {
  // One setting for one team and several teams (ADR-0044). A Circle saved earlier with two different values keeps them until a new one is picked.
  const mixed = settings.minTeam !== settings.minDepartment;
  const own = settingFloor(settings, records);
  const above = agreedAbove(records, own);
  const agreed = agreedFloor(records);
  const confirm = useConfirm();
  const [name, setName] = useState(settings.circleName);
  const clean = cleanCircleName(name);
  const [team, setTeam] = useState(settings.circleTeam);
  const saveTeam = () => {
    const t = cleanCircleName(team);
    if (t !== settings.circleTeam && onChange({ ...settings, circleTeam: t })) onStatus(t ? "Team name saved." : "Team name removed.");
    setTeam(t);
  };
  const link = clean ? inviteLink(window.location.href, { name: clean, team: settings.circleTeam, visibility: settings.visibility, minTeam: settings.minTeam, costs: settings.costs, off: [] }) : "";

  const saveName = () => {
    if (clean !== settings.circleName && onChange({ ...settings, circleName: clean })) onStatus(clean ? "Circle name saved." : "Circle name removed.");
    setName(clean);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      onStatus("Invite link copied.");
      toast.success("Invite link copied. Send it to your Circle.");
      track("invite-link-copied");
    } catch {
      toast.error("The link couldn't be copied. Select it and copy it yourself.");
    }
  };

  return (
    <>
    <section aria-labelledby="circle-h" className="rounded-lg border bg-muted/40 p-4">
      <h2 id="circle-h" className="font-semibold">Set up a Circle</h2>
      <p className="mb-4 max-w-prose text-sm text-muted-foreground">A Circle is the people who share their profiles with you: one squad or several. Three steps, then send the invite link.</p>
      <div className="grid gap-6 lg:grid-cols-2">
        <ol className="space-y-5">
            <li className="flex gap-3">
              <span aria-hidden="true" className="flex size-6 shrink-0 items-center justify-center rounded-full border border-primary text-xs font-medium text-primary">1</span>
              <div className="min-w-0 flex-1">
          <div className="grid gap-1.5">
            <Label htmlFor="circle-name">Circle name</Label>
            <Input id="circle-name" className="bg-card" value={name} maxLength={CIRCLE_NAME_MAX} aria-describedby="circle-name-hint"
              onChange={(e) => setName(e.target.value)} onBlur={saveName} />
            <p id="circle-name-hint" className="text-xs text-muted-foreground">Everyone who joins sees this name. It's also used in file names.</p>
          </div>
              </div>
            </li>
            <li className="flex gap-3">
              <span aria-hidden="true" className="flex size-6 shrink-0 items-center justify-center rounded-full border border-primary text-xs font-medium text-primary">2</span>
              <div className="min-w-0 flex-1">
          <div className="grid gap-1.5">
            <Label htmlFor="circle-team">Your team</Label>
            <Input id="circle-team" className="bg-card" value={team} maxLength={CIRCLE_NAME_MAX} placeholder="For example Payments" aria-describedby="circle-team-hint"
              onChange={(e) => setTeam(e.target.value)} onBlur={saveTeam} />
            <p id="circle-team-hint" className="text-xs text-muted-foreground">You and your direct reports. The invite fills this in on Where am I with AI?, so everyone uses the same team name and your team isn't split by a typo.</p>
          </div>
              </div>
            </li>
            <li className="flex gap-3">
              <span aria-hidden="true" className="flex size-6 shrink-0 items-center justify-center rounded-full border border-primary text-xs font-medium text-primary">3</span>
              <div className="min-w-0 flex-1">
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">What will you see?</legend>
            <RadioGroup value={settings.visibility} aria-describedby="visibility-hint"
              onValueChange={async (v) => {
                if (!isVisibility(v) || v === settings.visibility) return;
                const label = VISIBILITY_OPTIONS.find((o) => o.value === v)?.label;
                if (profileCount > 0 && !(await confirm(switchViewText(settings.visibility, v, profileCount)))) return;
                if (onChange({ ...settings, visibility: v })) onStatus(`${label} chosen.`);
              }}>
              {VISIBILITY_OPTIONS.map((o) => (
                <div key={o.value} className="flex items-start gap-3 rounded-md border p-3 has-[[data-state=checked]]:border-primary">
                  <RadioGroupItem id={`vis-${o.value}`} value={o.value} className="mt-0.5" />
                  <Label htmlFor={`vis-${o.value}`} className="flex flex-col items-start gap-0.5 font-normal">
                    <span className="font-medium">{o.label}</span>
                    <span className="text-sm text-muted-foreground">{o.hint}</span>
                  </Label>
                </div>
              ))}
            </RadioGroup>
            <p id="visibility-hint" className="text-xs text-muted-foreground">Your Circle sees this before they share anything. If you change it later, tell them first.</p>
          </fieldset>
              </div>
            </li>
        </ol>
        <div className="space-y-5">
          <div className="grid gap-1.5">
            <Label htmlFor="circle-link">Invite link</Label>
            <div className="flex gap-2">
              <Input id="circle-link" readOnly value={link} placeholder="Add a Circle name first" aria-describedby="circle-link-hint" className="bg-card" onFocus={(e) => e.currentTarget.select()} />
              <Button type="button" variant="outline" disabled={!link} onClick={() => void copy()}><Copy aria-hidden="true" />Copy</Button>
            </div>
            <p id="circle-link-hint" className="text-xs text-muted-foreground">The link holds only the Circle name, your team name, what you will see, the team size you hide and whether you see costs. Members answer on Where am I with AI? and send you their profile file.</p>
          </div>
          <div className="flex gap-3 rounded-md bg-card p-3 text-sm">
            <HeartHandshake className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p className="max-w-prose">{COACHING_NOTE}</p>
          </div>
        </div>
      </div>
    </section>
    <div className="grid gap-6 md:grid-cols-2">
      <LeadAndReports settings={settings} onChange={onChange} onStatus={onStatus} />
      <section aria-labelledby="privacy-h" className="space-y-4 rounded-lg border bg-card p-4">
        <h2 id="privacy-h" className="font-semibold">Privacy and costs</h2>
          <div className="space-y-3" data-testid="small-teams">
            <FloorSelect id="floor-team" label={settingLabel(settings.minTeam)} value={settings.minTeam}
              hint={`Members see this before they share: "${smallTeamText(settings.minTeam)}"`}
              onChange={(f) => { if (onChange({ ...settings, minTeam: f, minDepartment: f })) onStatus(`${settingLabel(f)}.`); }} />
            <HowCalculated label="How it works">
              <ul className="max-w-prose space-y-1" data-testid="small-teams-how">{smallTeamsHow(own).map((t) => <li key={t}>{t}</li>)}</ul>
            </HowCalculated>
            {mixed && <p className="max-w-prose text-sm text-muted-foreground" data-testid="mixed-note">Saved earlier with {settings.minTeam} for one team and {settings.minDepartment} for several teams. Picking a number here sets both.</p>}
            {above > 0 && agreed !== undefined && (
              <p role="note" className="max-w-prose rounded-md border border-amber-700 p-3 text-sm text-amber-900 dark:text-amber-200" data-testid="agreed-note">
                {above} {above === 1 ? "person" : "people"} shared when it was higher (up to {agreed}), so {agreed} still applies while their answers are loaded. Ask them to share again to use {own}.
              </p>
            )}
          </div>
        {children}
      </section>
    </div>
    </>
  );
}
