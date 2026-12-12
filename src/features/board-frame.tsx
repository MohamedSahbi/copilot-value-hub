// What every board shares (ADR-0037): its heading with "On this page", and one bottom row: the other boards, then Reference, Files & data
// and Settings (Q2, F6). Files & data and Settings are pages of their own since B5c, with the same frame.
import { Link } from "react-router-dom";
import { BookOpen, FolderOpen, PlayCircle, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { OnThisPage } from "@/components/on-this-page";
import { BOARDS, type BoardId, type BoardInfo } from "@/data/boards";

/** The board's heading. It also brings "On this page" (top right), so every board lists its sections. */
export function BoardHeader({ b }: { b: BoardInfo }) {
  return <PageHeader audience={b.audience} title={b.question} intro={b.opensOn} />;
}

/** The same heading for the pages next to the boards (Files & data, Settings). */
export function PageHeader({ audience, title, intro }: { audience: string; title: string; intro: string }) {
  return (
    <div className="space-y-2">
      <OnThisPage />
      <p className="text-sm text-muted-foreground">{audience}</p>
      <h1 tabIndex={-1} className="text-2xl font-semibold tracking-tight outline-none">{title}</h1>
      <p className="text-muted-foreground">{intro}</p>
    </div>
  );
}

/** The strip above a board while the demo is on (DESIGN.md, Demo bar). `what`: what the demo invents on this board. */
export function DemoBar({ what, onLeave }: { what: string; onLeave: () => void }) {
  return (
    <section aria-label="Demo" className="flex flex-wrap items-center gap-3 rounded-md border border-primary/50 bg-accent/60 px-4 py-3 text-sm">
      <PlayCircle className="size-4 shrink-0 text-primary" aria-hidden="true" />
      <p className="flex-1"><span className="font-medium">Demo.</span> {`These ${what} are invented. Anything you add yourself stays when you leave the demo.`}</p>
      <Button variant="ghost" size="sm" className="print:hidden" onClick={onLeave}>Leave the demo</Button>
    </section>
  );
}

/** "Settings" as a link, for the sentences that say what to change there (Q2, F15). */
export function SettingsLink() {
  return <Link to="/settings" className="underline underline-offset-4 hover:text-foreground">Settings</Link>;
}

/** "Files & data" as a link, for the sentences that say what to load there. */
export function FilesLink() {
  return <Link to="/files" className="underline underline-offset-4 hover:text-foreground">Files & data</Link>;
}

export function BoardLinks({ current }: { current: BoardId | "files" | "settings" }) {
  return (
    <nav aria-label="More" className="flex flex-wrap gap-3 print:hidden">
      {BOARDS.filter((b) => b.id !== current).map((b) => <Button key={b.id} variant="outline" asChild><Link to={b.path}>{b.question}</Link></Button>)}
      <Button variant="outline" asChild><Link to="/reference"><BookOpen aria-hidden="true" />Reference</Link></Button>
      {current !== "files" && <Button variant="outline" asChild><Link to="/files"><FolderOpen aria-hidden="true" />Files & data</Link></Button>}
      {current !== "settings" && <Button variant="outline" asChild><Link to="/settings"><Settings aria-hidden="true" />Settings</Link></Button>}
    </nav>
  );
}
