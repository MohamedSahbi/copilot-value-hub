import { useState, type DragEvent } from "react";
import { ClipboardList, FileUp, PlayCircle, ShieldCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileButton } from "@/features/shared";
import { cn } from "@/lib/utils";

/** The files Files & data reads. The landing page hands dropped or picked files straight to it. */
export const HUB_FILES = ".json,.ndjson,.jsonl,.csv";

export type StartTab = "fill" | "settings";

/**
 * The first screen when nothing is loaded: assess yourself, set up a Circle, load files, or try the demo.
 * Nothing is filled in until the person picks one, so a real Circle never starts from invented teams.
 */
export function Landing({ circleName, onStart, onFiles, onDemo }: {
  circleName?: string; onStart: (tab: StartTab) => void; onFiles: (files: File[]) => void; onDemo: () => void;
}) {
  const [over, setOver] = useState(false);
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    const files = [...e.dataTransfer.files];
    if (files.length) onFiles(files);
  };
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 px-4 py-10 sm:px-6">
      <div className="space-y-3 text-center">
        <h1 id="landing-h" tabIndex={-1} className="outline-none text-3xl font-semibold tracking-tight text-balance">What is GitHub Copilot worth to you and your team?</h1>
        <p className="mx-auto max-w-2xl text-muted-foreground text-pretty">
          Assess how you use Copilot and get tips, or bring your team's answers, usage data and costs together to see where the investment pays off.
          {circleName && <> This browser is set up for the Circle <span className="font-medium text-foreground">{circleName}</span>.</>}
        </p>
      </div>

      <section aria-labelledby="start-h" className="space-y-3">
        <h2 id="start-h" className="sr-only">Start</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-3 rounded-lg border p-5">
            <ClipboardList className="size-6 text-primary" aria-hidden="true" />
            <h3 className="font-semibold">Assess yourself</h3>
            <p className="flex-1 text-sm text-muted-foreground">About 10 minutes. You get your profile, tips for your next step, and a file you can send to your lead.</p>
            <Button className="self-start" onClick={() => onStart("fill")}>Start the self-assessment</Button>
          </div>
          <div className="flex flex-col gap-3 rounded-lg border p-5">
            <Users className="size-6 text-primary" aria-hidden="true" />
            <h3 className="font-semibold">Set up a Circle</h3>
            <p className="flex-1 text-sm text-muted-foreground">For leads and managers: name your team, choose what you will see, and copy an invite link for the people who report to you.</p>
            <Button variant="outline" className="self-start" onClick={() => onStart("settings")}>{circleName ? "Open your Circle" : "Set up your Circle"}</Button>
          </div>
        </div>
      </section>

      <section aria-labelledby="load-h"
        onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false); }} onDrop={onDrop}
        className={cn("space-y-3 rounded-lg border-2 border-dashed p-6 text-center transition-colors", over && "border-primary bg-accent")}>
        <FileUp className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
        <h2 id="load-h" className="font-semibold">Load your team's files</h2>
        <p className="mx-auto max-w-xl text-sm text-muted-foreground">
          Drop files here, or pick them: profile files your team sent you, a team pack you saved, or the GitHub Copilot usage export (NDJSON). Several at once is fine.
        </p>
        <FileButton label="Choose files" multiple accept={HUB_FILES} icon={FileUp} variant="outline" onFiles={onFiles} />
      </section>

      <div className="flex items-center gap-3 text-sm text-muted-foreground" aria-hidden="true">
        <span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" />
      </div>

      <section aria-labelledby="demo-h" className="space-y-3 text-center">
        <h2 id="demo-h" className="font-semibold">Not ready yet? Look around first</h2>
        <p className="mx-auto max-w-xl text-sm text-muted-foreground">
          The demo fills the page with invented teams and people, including a sample developer profile, so you can see every view before you use your own data.
        </p>
        <Button variant="secondary" onClick={onDemo}><PlayCircle aria-hidden="true" />Try the demo</Button>
      </section>

      <p className="mx-auto flex max-w-xl items-start justify-center gap-2 text-sm text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span>Everything stays in this browser tab. Nothing you load is sent anywhere, and it is gone when you close the tab.</span>
      </p>
    </div>
  );
}

/** Shown above the tabs while the demo's invented people are on the page. */
export function DemoBanner({ onOpenProfile, onLeave }: { onOpenProfile?: () => void; onLeave: () => void }) {
  return (
    <section aria-label="Demo" className="flex flex-wrap items-center gap-3 rounded-md border border-primary/50 bg-accent/60 px-4 py-3 text-sm">
      <PlayCircle className="size-4 shrink-0 text-primary" aria-hidden="true" />
      <p className="flex-1"><span className="font-medium">Demo.</span> These teams and people are invented. Anything you add yourself stays when you leave the demo.</p>
      {onOpenProfile && <Button variant="outline" size="sm" onClick={onOpenProfile}>Open the sample profile</Button>}
      <Button variant="ghost" size="sm" onClick={onLeave}>Leave the demo</Button>
    </section>
  );
}
