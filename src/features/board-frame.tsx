// What every board shares (ADR-0037): its heading, and the links to Reference, Files and data, and Settings.
import { Link } from "react-router-dom";
import { BookOpen, FolderOpen, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BoardInfo } from "@/data/boards";

export function BoardHeader({ b }: { b: BoardInfo }) {
  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">{b.audience}</p>
      <h1 tabIndex={-1} className="text-2xl font-semibold tracking-tight outline-none">{b.question}</h1>
      <p className="text-muted-foreground">{b.opensOn}</p>
    </div>
  );
}

export function BoardLinks() {
  return (
    <nav aria-label="More" className="flex flex-wrap gap-3">
      <Button variant="outline" asChild><Link to="/reference"><BookOpen aria-hidden="true" />Reference</Link></Button>
      <Button variant="outline" asChild><Link to="/explore" state={{ tab: "data" }}><FolderOpen aria-hidden="true" />Files and data</Link></Button>
      <Button variant="outline" asChild><Link to="/explore" state={{ tab: "settings" }}><Settings aria-hidden="true" />Settings</Link></Button>
      <Button variant="ghost" asChild><Link to="/">Ask another question</Link></Button>
    </nav>
  );
}
