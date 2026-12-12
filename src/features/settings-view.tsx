import { useState } from "react";
import { Eraser } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/hooks/use-confirm";
import { forgetThisDevice } from "@/lib/device";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { CircleSetup } from "@/features/circle-setup";
import { LiveStatus } from "@/components/live-status";
import type { CircleSnapshot, HubSettings } from "@/data/assessment";

export function SettingsView({ settings, profileCount, records, onChange }: { settings: HubSettings; profileCount: number; records?: { team: string; sharedWith?: CircleSnapshot }[]; onChange: (s: HubSettings) => boolean }) {
  const [status, setStatus] = useState("");
  // "Sections" and "Leader mindset statements" went in B5c: they switched the 42 questions that B5a removed (ADR-0057).
  return (
    <div className="space-y-6">
      <CircleSetup settings={settings} profileCount={profileCount} records={records} onChange={onChange} onStatus={setStatus}>
        <div className="flex items-start gap-3 border-t pt-4">
          <Switch id="sw-costs" checked={settings.costs} aria-describedby="sw-costs-hint" onCheckedChange={(c) => { if (onChange({ ...settings, costs: c })) setStatus(`Costs per team ${c ? "on" : "off"}.`); }} />
          <div className="grid gap-0.5">
            <Label htmlFor="sw-costs">Costs per team</Label>
            <p id="sw-costs-hint" className="text-xs text-muted-foreground">Off by default. Licences, credits, training and hourly cost, typed per team on Is AI paying off?, with the cost, break-even and return there. Members who open your Circle's invite after you turn this on are told "Your lead can see cost for this team": send it to them again.</p>
          </div>
        </div>
      </CircleSetup>
      <ForgetMe />
      <LiveStatus>{status}</LiveStatus>
    </div>
  );
}

/** "Forget me on this device" (ADR-0022): clears what this browser keeps and everything loaded in this tab. */
function ForgetMe() {
  const confirm = useConfirm();
  return (
    <section aria-labelledby="forget-h" className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-4">
      <div className="flex-1 space-y-1">
        <h2 id="forget-h" className="font-semibold">This device</h2>
        <p className="max-w-prose text-sm text-muted-foreground">This browser keeps only your GitHub handle and your settings. Profiles, answers and usage data are gone when you close the tab.</p>
      </div>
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
