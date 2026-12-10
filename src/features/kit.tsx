import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Where the site serves the kit: one zip with the skill and its scripts (decision 196), built at `dev` and `build`. */
export const KIT = `${import.meta.env.BASE_URL}delivery-kit/`;

/** The kit's download and install line, in the same words on every page that offers it (consistency rule, 9 Dec). */
export function KitDownload() {
  return (
    <>
      <Button asChild variant="outline" size="sm"><a href={`${KIT}copilot-value-hub.zip`} download><Download aria-hidden="true" />Download the kit</a></Button>
      <span className="mt-1 block">Unzip it into your skills folder:</span>
      <code className="mt-1 block w-fit rounded bg-muted px-2 py-1 font-mono text-xs">unzip ~/Downloads/copilot-value-hub.zip -d ~/.copilot/skills/</code>
      <span className="mt-1 block text-xs text-muted-foreground">For Claude Code: <code>~/.claude/skills/</code></span>
    </>
  );
}
