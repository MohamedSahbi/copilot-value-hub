import { useRef, useState, type RefObject } from "react";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface Scenario {
  situation: string;
  options: { label: string; right: boolean }[];
  why: string;
}

// Short on purpose: one situation per screen, so it fits a phone without scrolling.
const SCENARIOS: Scenario[] = [
  {
    situation: "Usage is 45 after an admin-heavy month. What now?",
    options: [
      { label: "Push the team to use it more", right: false },
      { label: "Compare with this team's next cycle", right: true },
      { label: "Move their credits to another team", right: false },
    ],
    why: "Usage follows the work. Compare a team with itself over time, not with other teams.",
  },
  {
    situation: "Team of 3: one person pulls the scores down. What now?",
    options: [
      { label: "Talk to that person", right: false },
      { label: "Talk with the whole team", right: true },
      { label: "Leave them out of the average", right: false },
    ],
    why: "Small teams point to individuals. People answered to get help, not to be singled out.",
  },
  {
    situation: "A team lands in “Check in”. Cut their credits?",
    options: [
      { label: "Yes, it's wasted spend", right: false },
      { label: "Not yet: ask what blocks them", right: true },
      { label: "Ignore it, self-assessments are unreliable", right: false },
    ],
    why: "Low use often means setup, unclear rules or work that doesn't suit AI yet. Fix the cause first; credits are the last lever.",
  },
];

/** `returnFocusTo`: where focus goes when the guide closes. The dialog has no trigger, so without it focus would drop to the page body. */
export function LeaderCheck({ open, onClose, returnFocusTo }: { open: boolean; onClose: () => void; returnFocusTo?: RefObject<HTMLElement | null> }) {
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<(number | null)[]>(SCENARIOS.map(() => null));
  const question = useRef<HTMLParagraphElement>(null);
  const s = SCENARIOS[step];
  const choice = picked[step];
  const last = step === SCENARIOS.length - 1;
  // Starts again from the first situation each time it opens.
  const close = () => { onClose(); setStep(0); setPicked(SCENARIOS.map(() => null)); };
  const next = () => { setStep((n) => n + 1); requestAnimationFrame(() => question.current?.focus()); };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) close(); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg"
        onCloseAutoFocus={(e) => { const el = returnFocusTo?.current; if (el) { e.preventDefault(); el.focus(); } }}>
        <DialogHeader>
          <DialogTitle>Before you read this board</DialogTitle>
          <DialogDescription>Three quick situations. Nothing is scored or saved.</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground tabular-nums" data-testid="leader-check-step">{step + 1} of {SCENARIOS.length}</p>
          <p ref={question} tabIndex={-1} id="lc-q" className="text-sm font-medium outline-none">{s.situation}</p>
          <div role="group" aria-labelledby="lc-q" className="grid gap-1.5">
            {s.options.map((o, oi) => {
              const chosen = choice === oi;
              const reveal = choice !== null;
              return (
                <Button key={`${step}-${oi}`} type="button" variant="outline" aria-pressed={chosen}
                  className={cn("h-auto min-h-11 justify-start gap-2 py-2 text-left whitespace-normal",
                    reveal && o.right && "border-green-700",
                    chosen && !o.right && "border-red-700")}
                  onClick={() => setPicked((p) => p.map((x, i) => (i === step ? oi : x)))}>
                  {reveal && o.right ? <Check className="size-4 shrink-0 text-green-800 dark:text-green-300" aria-label="Recommended" />
                    : chosen ? <X className="size-4 shrink-0 text-red-800 dark:text-red-300" aria-label="Not recommended" />
                    : <span className="size-4 shrink-0" aria-hidden="true" />}
                  {o.label}
                </Button>
              );
            })}
          </div>
          {choice !== null && <p role="status" className="rounded-md bg-muted p-2 text-sm">{s.why}</p>}
        </div>
        <DialogFooter className="flex-row justify-end gap-2">
          {!(last && choice !== null) && <Button variant="ghost" onClick={close}>Skip for now</Button>}
          {choice !== null && (last ? <Button onClick={close}>Open the board</Button> : <Button onClick={next}>Next</Button>)}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
