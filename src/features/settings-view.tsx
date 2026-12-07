import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { LiveStatus } from "@/components/live-status";
import { PILLARS, QUESTIONS, SECTION_TOGGLES, questionsFor, type HubSettings, type SectionKey } from "@/data/assessment";

export function SettingsView({ settings, onChange }: { settings: HubSettings; onChange: (s: HubSettings) => boolean }) {
  const [status, setStatus] = useState("");
  const [name, setName] = useState(settings.boardName);
  const onPillars = PILLARS.filter((p) => settings.enabled[p.id]).length;
  const asked = questionsFor("Developer", PILLARS.filter((p) => settings.enabled[p.id]).map((p) => p.id)).length;

  const toggle = (key: SectionKey, on: boolean) => {
    const next = { ...settings, enabled: { ...settings.enabled, [key]: on } };
    if (onChange(next)) setStatus(`${SECTION_TOGGLES.find((t) => t.key === key)?.label} ${on ? "on" : "off"}.`);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <section aria-labelledby="sec-h" className="rounded-lg border bg-card p-4">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="sec-h" className="font-semibold">Sections</h2>
          <p className="text-sm text-muted-foreground tabular-nums">{onPillars} of {PILLARS.length} perspectives on · {asked} of {QUESTIONS.filter((q) => !q.leadersOnly).length} developer questions</p>
        </div>
        <ul className="divide-y">
          {SECTION_TOGGLES.map((t) => {
            const isLastPillar = t.key !== "metrics" && settings.enabled[t.key] && onPillars === 1;
            const count = t.key === "metrics" ? null : QUESTIONS.filter((q) => (q.pillar ?? q.gate) === t.key && !q.leadersOnly).length;
            return (
              <li key={t.key} className="flex items-center justify-between gap-4 py-3">
                <Label htmlFor={`sw-${t.key}`} className="flex flex-col items-start gap-0.5 font-normal">
                  <span className="font-medium">{t.label}</span>
                  <span className="text-xs text-muted-foreground">{count === null ? "Usage columns, matching and usage axis" : `${count} questions`}</span>
                </Label>
                <Switch id={`sw-${t.key}`} checked={settings.enabled[t.key]} disabled={isLastPillar} onCheckedChange={(c) => toggle(t.key, c)} />
              </li>
            );
          })}
        </ul>
      </section>
      <div className="space-y-6">
      <section aria-labelledby="lead-h" className="rounded-lg border bg-card p-4">
        <h2 id="lead-h" className="mb-1 font-semibold">Leader tools</h2>
        <ul className="divide-y">
          {([
            ["leaderCheck", "Before you read this board", "Three situations shown once on the Team board and Investment view"],
            ["mindsetQuestions", "Leader mindset statements", "2 extra questions for leaders, scored under Time & enablement"],
          ] as const).map(([key, label, hint]) => (
            <li key={key} className="flex items-center justify-between gap-4 py-3">
              <Label htmlFor={`sw-${key}`} className="flex flex-col items-start gap-0.5 font-normal">
                <span className="font-medium">{label}</span>
                <span className="text-xs text-muted-foreground">{hint}</span>
              </Label>
              <Switch id={`sw-${key}`} checked={settings[key]} onCheckedChange={(c) => { if (onChange({ ...settings, [key]: c })) setStatus(`${label} ${c ? "on" : "off"}.`); }} />
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="name-h" className="space-y-3 rounded-lg border bg-card p-4">
        <h2 id="name-h" className="font-semibold">Board</h2>
        <div className="grid gap-1.5">
          <Label htmlFor="board-name">Board or room name</Label>
          <Input id="board-name" value={name} onChange={(e) => setName(e.target.value)}
            onBlur={() => { if (name !== settings.boardName && onChange({ ...settings, boardName: name.trim() })) setStatus("Name saved."); }} />
        </div>
        <p className="text-xs text-muted-foreground">Used in team pack and slice file names. Settings travel inside the team pack.</p>
      </section>
      </div>
      <LiveStatus>{status}</LiveStatus>
    </div>
  );
}
