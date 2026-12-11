// What every board shares (ADR-0037): its heading, and one bottom row: the other boards, then Reference, Files & data
// and Settings (Q2, F6).
import { Link } from "react-router-dom";
import { BookOpen, FolderOpen, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BOARDS, type BoardId, type BoardInfo } from "@/data/boards";

export function BoardHeader({ b }: { b: BoardInfo }) {
  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">{b.audience}</p>
      <h1 tabIndex={-1} className="text-2xl font-semibold tracking-tight outline-none">{b.question}</h1>
      <p className="text-muted-foreground">{b.opensOn}</p>
    </div>
  );
}

/** "Settings" as a link, for the sentences that say what to change there (Q2, F15). */
export function SettingsLink() {
  return <Link to="/explore" state={{ tab: "settings" }} className="underline underline-offset-4 hover:text-foreground">Settings</Link>;
}

export function BoardLinks({ current }: { current: BoardId }) {
  return (
    <nav aria-label="More" className="flex flex-wrap gap-3 print:hidden">
      {BOARDS.filter((b) => b.id !== current).map((b) => <Button key={b.id} variant="outline" asChild><Link to={b.path}>{b.question}</Link></Button>)}
      <Button variant="outline" asChild><Link to="/reference"><BookOpen aria-hidden="true" />Reference</Link></Button>
      <Button variant="outline" asChild><Link to="/explore" state={{ tab: "data" }}><FolderOpen aria-hidden="true" />Files & data</Link></Button>
      <Button variant="outline" asChild><Link to="/explore" state={{ tab: "settings" }}><Settings aria-hidden="true" />Settings</Link></Button>
    </nav>
  );
}
