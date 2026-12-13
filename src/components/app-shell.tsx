import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigationType } from "react-router-dom";
import { Gauge } from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { jumpTo } from "@/lib/utils";
import { showPendingAnchor } from "@/lib/anchor";
import { STATS_NOTE, statsOn } from "@/lib/stats";
import { ThemeSwitch } from "@/components/theme-switch";
import { applyTheme, readTheme, saveTheme, type Theme } from "@/lib/theme";
import { REPO_PUBLIC, REPO_URL, SITE_URL, VERSION, feedbackLink, releaseUrl } from "@/lib/about";
import { track } from "@/lib/stats";

const FEEDBACK = feedbackLink(VERSION);

/** Opens in a new tab: leaving this one would lose what is loaded (it lives in memory only, ADR-0022). */
function OutLink({ href, children, onClick }: { href: string; children: string; onClick?: () => void }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" onClick={onClick} className="underline underline-offset-4 hover:text-foreground">
      {children}<span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

/** On every page, so each board is one click away, also from today's views (Mohamed, 9 Dec: "once you leave /me you never find your way back"). */
const MENU = [
  { to: "/me", label: "Me" }, { to: "/team", label: "Team" }, { to: "/value", label: "Value" }, { to: "/project", label: "Project" }, { to: "/reference", label: "Reference" },
  { to: "/files", label: "Files & data" }, { to: "/settings", label: "Settings" },
] as const;

/** Where a page can put a control in the sticky header, beside the theme switch. */
export const HEADER_SLOT = "header-slot";
/** The main area: skip links land here, and "On this page" lists its sections on pages without tabs. */
export const MAIN_ID = "work";

export function AppShell() {
  const [theme, setTheme] = useState<Theme>(readTheme);
  const { pathname } = useLocation();
  const navType = useNavigationType();
  const onWhatsNew = pathname === "/whats-new";
  const changeTheme = (t: Theme) => { setTheme(t); saveTheme(t); applyTheme(t); };
  // A message such as "Loaded …" is about the page it came from: close it when another page opens (Q2, F21).
  // Not on the first page: a message that page shows as it opens (the tip ticks moved from this browser, `tips-card.tsx`) must stay (PR #73 review).
  const shownPath = useRef(pathname);
  useEffect(() => { if (shownPath.current !== pathname) { shownPath.current = pathname; toast.dismiss(); } }, [pathname]);
  // "Skip to content" opened in a new tab: move to the main area.
  useEffect(() => { showPendingAnchor((id) => id === "work"); }, []);
  // A new page replaces the link that had focus: move focus to the page's heading, so keyboard and screen reader
  // users start at the top of what opened. Not on the first load, and not when the new page already placed focus
  // itself, for example in the leader guide that opens with the demo (PR #28 review).
  const firstPath = useRef(true);
  useEffect(() => {
    // A redirect (an invite opening today's views) replaces the address: that is still the first load.
    if (firstPath.current || navType === "REPLACE") { firstPath.current = false; return; }
    const main = document.getElementById("work");
    if (!main) return;
    const placed = () => {
      const active = document.activeElement;
      return !!active && active !== main && (main.contains(active) || !!active.closest('[role="dialog"],[role="alertdialog"]'));
    };
    const focusHeading = () => {
      if (placed()) return true;
      // Today's views have no page heading: their open tab stands in for it.
      const heading = main.querySelector<HTMLElement>('h1, [role="tab"][aria-selected="true"]');
      // A page that loads on first open shows its heading a moment later.
      if (!heading) return false;
      if (!heading.hasAttribute("tabindex")) heading.setAttribute("tabindex", "-1");
      heading.focus({ preventScroll: true });
      window.scrollTo({ top: 0 });
      return true;
    };
    let obs: MutationObserver | undefined;
    const frame = requestAnimationFrame(() => {
      if (focusHeading()) return;
      obs = new MutationObserver(() => { if (focusHeading()) obs?.disconnect(); });
      obs.observe(main, { childList: true, subtree: true });
    });
    const stop = window.setTimeout(() => obs?.disconnect(), 3000);
    return () => { cancelAnimationFrame(frame); obs?.disconnect(); window.clearTimeout(stop); };
  }, [pathname, navType]);
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#work" onClick={jumpTo("work")} className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-background focus:px-3 focus:py-2 focus:outline-2 focus:outline-ring">
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur print:hidden">
        <div className="mx-auto flex min-h-14 w-full max-w-7xl flex-wrap items-center gap-x-3 px-4 sm:px-6">
          {/* Back to the question. What is loaded stays: it lives above the routes. */}
          <Link to="/" className="flex items-center gap-3 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground"><Gauge className="size-4" aria-hidden="true" /></span>
            <span className="font-semibold">Copilot Value Hub</span>
          </Link>
          {/* The beta label opens the tester guide (Mohamed's pick A after pictures, decision 230: a badge, the header keeps its height). */}
          <Link to="/beta" className="rounded-full border px-2 py-0.5 text-xs font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
            aria-label="Beta: how to test this version">Beta</Link>
          <nav aria-label="Boards" className="order-last -mx-1 flex w-full gap-1 overflow-x-auto pb-2 md:order-none md:mx-0 md:w-auto md:pb-0">
            {MENU.map((m) => (
              <NavLink key={m.to} to={m.to}
                className={({ isActive }) => `whitespace-nowrap rounded-md px-2.5 py-1.5 text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring ${isActive ? "bg-muted font-medium text-foreground" : "text-muted-foreground"}`}>
                {m.label}
              </NavLink>
            ))}
          </nav>
          {/* The top right is where the eye lands first after the name (Z pattern): pages put their "On this page" button here. */}
          <div className="ml-auto flex items-center gap-2"><div id={HEADER_SLOT} className="contents" /><ThemeSwitch value={theme} onChange={changeTheme} /></div>
        </div>
      </header>
      <main id={MAIN_ID} tabIndex={-1} className="flex flex-1 flex-col scroll-mt-14 outline-none">
        <div className="flex-1 animate-in fade-in duration-150 motion-reduce:animate-none">
          <Outlet />
        </div>
      </main>
      <footer className="border-t print:hidden">
        <div className="mx-auto w-full max-w-7xl space-y-2 px-4 py-3 text-xs text-muted-foreground sm:px-6">
          <nav aria-label="About this site" className="flex flex-wrap gap-x-4 gap-y-1">
            {/* "What's new" opens in a new tab too: this tab keeps what is loaded. */}
            {onWhatsNew ? <span aria-current="page">What's new</span> : <OutLink href="#/whats-new">What's new</OutLink>}
            {FEEDBACK && <OutLink href={FEEDBACK} onClick={() => track("feedback-opened")}>Send feedback</OutLink>}
            {REPO_PUBLIC && <OutLink href={REPO_URL}>Source on GitHub</OutLink>}
            <OutLink href={SITE_URL}>mohamedsahbi.com</OutLink>
            {REPO_PUBLIC ? <OutLink href={releaseUrl(VERSION)}>{`Version ${VERSION}`}</OutLink> : <span>{`Version ${VERSION}`}</span>}
          </nav>
          {statsOn() && <p>{STATS_NOTE}</p>}
        </div>
      </footer>
      <Toaster theme={theme} />
    </div>
  );
}

export default AppShell;
