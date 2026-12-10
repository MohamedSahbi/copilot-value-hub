import { useState } from "react";
import { Eraser } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/hooks/use-confirm";
import { forgetThisDevice } from "@/lib/device";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { CircleSetup } from "@/features/circle-setup";
import { LiveStatus } from "@/components/live-status";
import { PILLARS, QUESTIONS, SECTION_TOGGLES, questionsFor, type CircleSnapshot, type HubSettings, type SectionKey } from "@/data/assessment";

export function SettingsView({ settings, profileCount, records, onChange }: { settings: HubSettings; profileCount: number; records?: { team: string; sharedWith?: CircleSnapshot }[]; onChange: (s: HubSettings) => boolean }) {
  const [status, setStatus] = useState("");
  const onPillars = PILLARS.filter((p) => settings.enabled[p.id]).length;
  const asked = questionsFor("Developer", PILLARS.filter((p) => settings.enabled[p.id]).map((p) => p.id)).length;

  const toggle = (key: SectionKey, on: boolean) => {
    const next = { ...settings, enabled: { ...settings.enabled, [key]: on } };
    if (onChange(next)) setStatus(`${SECTION_TOGGLES.find((t) => t.key === key)?.label} ${on ? "on" : "off"}.`);
  };

  return (
    <div className="space-y-6">
    <CircleSetup settings={settings} profileCount={profileCount} records={records} onChange={onChange} onStatus={setStatus} />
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
            ["costs", "Costs per team", "Off by default. Licences, credits, training and hourly cost on Investment, the seats and return on investment charts, and the cost line on Is AI paying off? Members who open your Circle's invite after you turn this on are told \"Your lead can see cost for this team\": send it to them again."],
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
      <ForgetMe />
      </div>
    </div>
      <LiveStatus>{status}</LiveStatus>
    </div>
  );
}

/** "Forget me on this device" (ADR-0022): clears what this browser keeps and everything loaded in this tab. */
function ForgetMe() {
  const confirm = useConfirm();
  return (
    <section aria-labelledby="forget-h" className="rounded-lg border bg-card p-4">
      <h2 id="forget-h" className="mb-1 font-semibold">This device</h2>
      <p className="mb-3 text-sm text-muted-foreground">This browser keeps only your GitHub handle and your settings. Profiles, answers and usage data are gone when you close the tab.</p>
      <Button variant="outline" onClick={async () => {
        if (!(await confirm({
          title: "Forget me on this device?",
          description: "This removes your handle and preferences from this browser and clears everything loaded in this tab. Download your profile file or team pack first if you want to keep them.",
          confirmLabel: "Forget me", destructive: true,
        }))) return;
        forgetThisDevice();
        window.location.replace(window.location.pathname);
      }}><Eraser aria-hidden="true" />Forget me on this device</Button>
    </section>
  );
}
