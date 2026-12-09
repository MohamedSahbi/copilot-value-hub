// Plain-words notes about a usage export once the adapter has read it: where GitHub's phase differs from ours,
// and fields no adapter reads. Shown in "Files loaded in this tab". Counts only, never a handle.
import { latestDay, type ToolActivityDay, type Warnings } from "@/data/canonical";
import { phasesFor } from "@/data/phases";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function phaseNotes(activity: readonly ToolActivityDay[], warnings: Warnings): string[] {
  const notes: string[] = [];
  const end = latestDay(activity);
  if (end) {
    const res = phasesFor(activity, end);
    const label = res.people.find((p) => p.mapping)?.mapping;
    if (res.mismatches > 0 && label) {
      notes.push(`GitHub's own phase differs from this hub's for ${plural(res.mismatches, "person", "people")} (${label}); this hub's phase is kept`);
    }
    const unknown = Object.keys(res.unknownLabels);
    if (unknown.length) notes.push(`GitHub phase ${unknown.length === 1 ? "label" : "labels"} this hub doesn't know: ${unknown.slice(0, 3).join(", ")}`);
  }
  const fields = Object.keys(warnings).filter((w) => w.startsWith("field not read: ")).map((w) => w.slice("field not read: ".length));
  const more = warnings["more fields not read"] ?? 0;
  if (fields.length) notes.push(`fields this hub doesn't read yet: ${fields.join(", ")}${more ? ` and ${more} more` : ""}`);
  return notes;
}
