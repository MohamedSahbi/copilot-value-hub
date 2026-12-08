import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Gauge } from "lucide-react";
import { Toaster } from "@/components/ui/sonner";
import { jumpTo } from "@/lib/utils";
import { showPendingAnchor } from "@/lib/anchor";
import { STATS_NOTE, statsOn } from "@/lib/stats";
import { ThemeSwitch } from "@/components/theme-switch";
import { applyTheme, readTheme, saveTheme, type Theme } from "@/lib/theme";
import { REPO_URL, SITE_URL, VERSION, feedbackUrl, releaseUrl } from "@/lib/about";
import { track } from "@/lib/stats";

/** Opens in a new tab: leaving this one would lose what is loaded (it lives in memory only, ADR-0022). */
function OutLink({ href, children, onClick }: { href: string; children: string; onClick?: () => void }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" onClick={onClick} className="underline underline-offset-4 hover:text-foreground">
      {children}<span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

/** Where a page can put a control in the sticky header, beside the theme switch. */
export const HEADER_SLOT = "header-slot";

export function AppShell() {
  const [theme, setTheme] = useState<Theme>(readTheme);
  const onWhatsNew = useLocation().pathname === "/whats-new";
  const changeTheme = (t: Theme) => { setTheme(t); saveTheme(t); applyTheme(t); };
  // "Skip to content" opened in a new tab: move to the main area.
  useEffect(() => { showPendingAnchor((id) => id === "work"); }, []);
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#work" onClick={jumpTo("work")} className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-background focus:px-3 focus:py-2 focus:outline-2 focus:outline-ring">
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-7xl items-center gap-3 px-4 sm:px-6">
          <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground"><Gauge className="size-4" aria-hidden="true" /></span>
          <span className="font-semibold">Copilot Value Hub</span>
          {/* The top right is where the eye lands first after the name (Z pattern): pages put their "On this page" button here. */}
          <div className="ml-auto flex items-center gap-2"><div id={HEADER_SLOT} className="contents" /><ThemeSwitch value={theme} onChange={changeTheme} /></div>
        </div>
      </header>
      <main id="work" tabIndex={-1} className="flex flex-1 flex-col scroll-mt-14 outline-none">
        <div className="flex-1 animate-in fade-in duration-150 motion-reduce:animate-none">
          <Outlet />
        </div>
      </main>
      <footer className="border-t">
        <div className="mx-auto w-full max-w-7xl space-y-2 px-4 py-3 text-xs text-muted-foreground sm:px-6">
          <nav aria-label="About this site" className="flex flex-wrap gap-x-4 gap-y-1">
            {/* "What's new" opens in a new tab too: this tab keeps what is loaded. */}
            {onWhatsNew ? <span aria-current="page">What's new</span> : <OutLink href="#/whats-new">What's new</OutLink>}
            <OutLink href={feedbackUrl(VERSION)} onClick={() => track("feedback-opened")}>Send feedback</OutLink>
            <OutLink href={REPO_URL}>Source on GitHub</OutLink>
            <OutLink href={SITE_URL}>mohamedsahbi.com</OutLink>
            <OutLink href={releaseUrl(VERSION)}>{`Version ${VERSION}`}</OutLink>
          </nav>
          {statsOn() && <p>{STATS_NOTE}</p>}
        </div>
      </footer>
      <Toaster theme={theme} />
    </div>
  );
}

export default AppShell;
