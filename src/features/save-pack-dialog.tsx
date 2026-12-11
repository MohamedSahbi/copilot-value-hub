// "Save team pack": one dialog, two choices (decision 205). The pack the lead keeps holds names and the Circle's secret;
// the copy to send on holds a code for each person and leaves out what should not leave the Circle (ADR-0045, ADR-0040).
import { useState } from "react";
import { Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

function Choice({ id, title, what, holds, leaves, button, disabled, onSave }: { id: string; title: string; what: string; holds: string[]; leaves: string[]; button: string; disabled: boolean; onSave: () => void }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2 rounded-lg border p-4">
      <h3 id={id} className="font-semibold">{title}</h3>
      <p className="text-sm text-muted-foreground">{what}</p>
      <p className="mt-1 text-xs font-medium">Holds</p>
      <ul className="list-disc pl-5 text-sm">{holds.map((h) => <li key={h}>{h}</li>)}</ul>
      <p className="mt-1 text-xs font-medium">Leaves out</p>
      <ul className="list-disc pl-5 text-sm">{leaves.map((h) => <li key={h}>{h}</li>)}</ul>
      <div className="flex-1" />
      <Button variant="outline" className="mt-2" disabled={disabled} onClick={onSave}>{button}</Button>
    </section>
  );
}

/**
 * `empty`: nothing of your own is loaded (only the demo, or nothing). The button still opens the dialog, so the two
 * choices can be seen, and the dialog says why there is nothing to save yet: a disabled button gave no reason.
 */
export function SavePackDialog({ empty, demoOn, costsOn, onKeep, onSendOn }: { empty: boolean; demoOn: boolean; costsOn: boolean; onKeep: () => void; onSendOn: () => void }) {
  const [open, setOpen] = useState(false);
  const costs = costsOn ? "Costs per team and the share of saved time" : null;
  const noCosts = "Costs, while \"Costs per team\" is off in Settings";
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline"><Package aria-hidden="true" />Save team pack</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Save team pack</DialogTitle>
          <DialogDescription>Who is this file for? It stays on your computer until you send it yourself.</DialogDescription>
        </DialogHeader>
        {empty && (
          <p role="note" className="rounded-md border border-amber-700 p-3 text-sm text-amber-900 dark:text-amber-200" data-testid="pack-empty">
            {demoOn ? "Nothing of your own to save yet: a team pack never holds the demo's invented people. " : "Nothing to save yet. "}
            Load your team's profile files or a team pack with Load files, or answer the questions on Where am I with AI?, then save here.
          </p>
        )}
        <div className="grid gap-3 md:grid-cols-2">
          <Choice id="pack-keep-h" title="For you to keep" what="Load it again next time to pick up where you left off. Don't send it on."
            holds={["Names, GitHub handles and work emails", "The Circle's secret that makes the codes", "Your list of reports and project rosters", "Value stories and typed answers", ...(costs ? [costs] : [])]}
            leaves={costs ? ["Nothing you loaded or typed"] : [noCosts]}
            button="Save pack to keep" disabled={empty} onSave={() => { setOpen(false); onKeep(); }} />
          <Choice id="pack-send-h" title="To send on" what="For your department lead, to see several teams together."
            holds={["A code for each person instead of their name, the same code in every period", "Usage, phases, picked answers and delivery numbers", "Your Circle's settings for hiding small teams, which their boards follow too", ...(costs ? [costs] : [])]}
            leaves={["Names, handles, work emails and the Circle's secret", "Your list of reports and project rosters", "Notes, typed answers (wins, frustrations) and value stories", ...(costs ? [] : [noCosts])]}
            button="Save copy to send on" disabled={empty} onSave={() => { setOpen(false); onSendOn(); }} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
