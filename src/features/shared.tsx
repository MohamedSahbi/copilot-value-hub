import { useRef } from "react";
import { ChevronDown, Info, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { LOW_CONFIDENCE_TEXT, lowConfidence } from "@/data/floors";

/** A label, never a block: under 5 people one person's week moves the average a lot (ADR-0032). */
export function ConfidenceBadge({ n, compact = false }: { n: number; compact?: boolean }) {
  if (!lowConfidence(n)) return null;
  return (
    <Badge variant="outline" title={LOW_CONFIDENCE_TEXT} className="border-amber-700 text-amber-900 dark:text-amber-200">
      {/* compact: where the head count already shows next to it. */}
      Low confidence{compact ? "" : ` · ${n} ${n === 1 ? "person" : "people"}`}<span className="sr-only">. {LOW_CONFIDENCE_TEXT}</span>
    </Badge>
  );
}

export function FileButton({ label, srLabel, accept, multiple, folder, icon: Icon, variant = "default", size = "default", onFiles }: {
  label: string; srLabel?: string; accept: string; multiple?: boolean; folder?: boolean; icon: LucideIcon;
  variant?: "default" | "outline"; size?: "default" | "sm"; onFiles: (files: File[]) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  // Not in React's types, but every desktop browser supports it.
  const folderProps = folder ? { webkitdirectory: "", directory: "" } : {};
  return (
    <>
      <input ref={ref} type="file" accept={accept} multiple={multiple || folder} {...folderProps} className="sr-only" tabIndex={-1} aria-hidden="true"
        onChange={(e) => { const list = e.target.files ? [...e.target.files] : []; if (list.length) onFiles(list); e.target.value = ""; }} />
      <Button type="button" variant={variant} size={size} onClick={() => ref.current?.click()}>
        <Icon aria-hidden="true" />{label}{srLabel && <span className="sr-only"> {srLabel}</span>}
      </Button>
    </>
  );
}

export function StorageNote() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground"><Info className="size-4" aria-hidden="true" />Kept in this tab only</Button>
      </PopoverTrigger>
      <PopoverContent className="max-w-xs text-sm">
        Responses and usage-metric summaries stay in this browser tab only. Nothing is uploaded, and they are gone when you close the tab: save a team pack to keep them. Your settings are remembered in this browser until you choose "Forget me on this device" in Settings.
      </PopoverContent>
    </Popover>
  );
}

/** Expandable "How this is calculated" panel shown under each chart or score. */
export function HowCalculated({ children, label = "How this is calculated" }: { children: ReactNode; label?: string }) {
  return (
    <Collapsible className="mt-3 border-t pt-2">
      <CollapsibleTrigger asChild>
        <Button variant="ghost" size="sm" className="group -ml-2 gap-1.5 text-muted-foreground">
          <ChevronDown className="size-4 transition-transform group-data-[state=open]:rotate-180" aria-hidden="true" />{label}
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-1.5 pt-1 text-sm [&_li]:ml-4 [&_li]:list-disc">
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
}
