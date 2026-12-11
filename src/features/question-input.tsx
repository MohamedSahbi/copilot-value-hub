import { Star } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import { AGREE, type Question } from "@/data/assessment";

/** One question's answer control: choices, a 1 to 5 agree scale, stars, a number or text. Labelled by `q-<id>-label`. */
export function QuestionInput({ q, value, onChange }: { q: Question; value: string | string[] | undefined; onChange: (v: string | string[]) => void }) {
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
