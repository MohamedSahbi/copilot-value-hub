import { useState, type RefObject } from "react";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface Scenario {
  situation: string;
  options: { label: string; right: boolean }[];
  why: string;
}

const SCENARIOS: Scenario[] = [
  {
    situation: "A team shows usage 45, and half of the team had an admin-heavy month. What do you do?",
    options: [
      { label: "Push the team to use Copilot more", right: false },
      { label: "Compare with this team's next cycle, not with other teams", right: true },
      { label: "Move their credits to a team with higher usage", right: false },
    ],
    why: "Usage follows the work. A month of meetings and admin means less hands-on engineering, so lower usage is expected. The fair comparison is the same team over time.",
  },
  {
    situation: "In a team of 3, one person's answers pull the scores down. What do you do?",
    options: [
      { label: "Talk to that person about their scores", right: false },
      { label: "Nothing based on the board; talk with the team as a whole", right: true },
      { label: "Leave them out so the team average looks right", right: false },
    ],
    why: "In small teams the board points to individuals, which is why it is marked low confidence. People answered honestly to get help, not to be singled out.",
  },
  {
    situation: "A team lands in “Check in”. Should you cut their credits?",
    options: [
      { label: "Yes, low use and low value means wasted spend", right: false },
      { label: "Not first: ask what blocks them, then decide after a cycle", right: true },
      { label: "Ignore it; self-assessments are not reliable", right: false },
    ],
    why: "Low use is often setup, budget fear, unclear rules or work that doesn't suit AI today. Fix the cause first; credits are the last lever, not the first.",
  },
];

/** `returnFocusTo`: where focus goes when the guide closes. The dialog has no trigger, so without it focus would drop to the page body. */
export function LeaderCheck({ open, onClose, returnFocusTo }: { open: boolean; onClose: () => void; returnFocusTo?: RefObject<HTMLElement | null> }) {
  const [picked, setPicked] = useState<(number | null)[]>(SCENARIOS.map(() => null));
  const done = picked.every((p) => p !== null);

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl"
        onCloseAutoFocus={(e) => { const el = returnFocusTo?.current; if (el) { e.preventDefault(); el.focus(); } }}>
        <DialogHeader>
          <DialogTitle>Before you read this board</DialogTitle>
          <DialogDescription>Three situations, about a minute. Nothing is scored or saved.</DialogDescription>
        </DialogHeader>
        <ol className="space-y-5">
          {SCENARIOS.map((s, si) => {
            const choice = picked[si];
            return (
              <li key={si} className="space-y-2">
                <p id={`lc-${si}`} className="text-sm font-medium">{si + 1}. {s.situation}</p>
                <div role="group" aria-labelledby={`lc-${si}`} className="grid gap-1.5">
                  {s.options.map((o, oi) => {
                    const chosen = choice === oi;
                    const reveal = choice !== null;
                    return (
                      <Button key={oi} type="button" variant="outline" aria-pressed={chosen}
                        className={cn("h-auto justify-start gap-2 py-2 text-left whitespace-normal",
                          reveal && o.right && "border-green-700",
                          chosen && !o.right && "border-red-700")}
                        onClick={() => setPicked((p) => p.map((x, i) => (i === si ? oi : x)))}>
                        {reveal && o.right ? <Check className="size-4 shrink-0 text-green-800 dark:text-green-300" aria-label="Recommended" />
                          : chosen ? <X className="size-4 shrink-0 text-red-800 dark:text-red-300" aria-label="Not recommended" />
                          : <span className="size-4 shrink-0" aria-hidden="true" />}
                        {o.label}
                      </Button>
                    );
                  })}
                </div>
                {choice !== null && <p role="status" className="rounded-md bg-muted p-2 text-sm">{s.why}</p>}
              </li>
            );
          })}
        </ol>
        <DialogFooter>
          <Button onClick={onClose}>{done ? "Open the board" : "Skip for now"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
