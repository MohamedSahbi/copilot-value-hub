// Opening your own profile file on `/me` (ADR-0010, ADR-0022): the check that it is yours, and the button.
import { toast } from "sonner";
import { FolderOpen } from "lucide-react";
import type { Response } from "@/data/assessment";
import { MAX_FILE_MB, parseHubJson, tooBig } from "@/data/files";
import { handleKey } from "@/data/matching";
import { readSavedHandle as savedHandle } from "@/lib/device";
import { FileButton } from "@/features/shared";
import { track } from "@/lib/stats";
import { useConfirm } from "@/hooks/use-confirm";


/**
 * Checks that a profile file is the person's own before it opens on their page (ADR-0010). With a saved handle the
 * handles must match (your own profile in a loaded team pack still opens). Without one, a profile someone shared
 * with this page is refused, and any other asks "Is this you?". Returns true when it may open; says why when not.
 */
export function useOwnProfileCheck(sharedId: (id: string) => boolean, suffix: string) {
  const confirm = useConfirm();
  return async (p: Response): Promise<boolean> => {
    const mine = savedHandle();
    if (mine && p.handle) {
      if (handleKey(p.handle, suffix) !== handleKey(mine, suffix)) { toast.error(`This profile belongs to ${p.handle}, not to you (${mine}). Open your own profile file here.`); return false; }
      return true;
    }
    if (sharedId(p.id)) { toast.error("This profile was shared with you by someone else. Only its owner can open it here."); return false; }
    // No handle to compare (none saved here, or none in the file): ask before opening someone's answers (PR #19 re-review).
    const who = [p.name?.trim() || "No name", p.handle?.trim() && `@${p.handle.trim()}`, [p.role, p.team && `in ${p.team}`].filter(Boolean).join(" ")].filter(Boolean).join(", ");
    return confirm({
      title: "Is this you?",
      description: `This profile file belongs to: ${who}. Open it only if it is your own. Someone else's profile file stays theirs: send it back or load it in Files & data if they shared it with your Circle.`,
      confirmLabel: "Yes, it's mine", cancelLabel: "No, don't open it",
    });
  };
}

/** Opens the developer's own saved profile file, to get back to their tips (ADR-0022). */
/** `sharedId`: true for a profile someone else shared with this page, which only its owner may open here (ADR-0010). */
export function OpenOwnProfile({ onOpen, sharedId, suffix, size }: { onOpen: (r: Response) => void; sharedId: (id: string) => boolean; suffix: string; size?: "default" | "sm" }) {
  const isOwn = useOwnProfileCheck(sharedId, suffix);
  const open = async (file: File) => {
    if (tooBig(file)) { toast.error(`This file is larger than ${MAX_FILE_MB} MB. A profile file is much smaller: check that you picked the right one.`); return; }
    try {
      const res = parseHubJson(JSON.parse(await file.text()), `own-${Date.now().toString(36)}`);
      if (res.error) { toast.error(res.error); return; }
      if (res.settings || res.profiles.length !== 1) { toast.error("Open your own profile file here. Team packs and other files go in Files & data."); return; }
      const p = res.profiles[0];
      if (!(await isOwn(p))) return;
      onOpen(p);
      toast.success("Your profile is open. Download it again after you tick tips, to keep them.");
      track("profile-file-opened");
    } catch {
      toast.error("This file could not be read.");
    }
  };
  return <FileButton label="Open your profile file" accept=".json,application/json" variant="outline" size={size} icon={FolderOpen} onFiles={(f) => void open(f[0])} />;
}
