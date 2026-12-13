import { Suspense, lazy, type ReactElement } from "react";
import { Navigate } from "react-router-dom";
import { HomeIcon, type LucideIcon } from "lucide-react";
import { FirstVisitPage } from "@/pages/first-visit";
import { MePage } from "@/pages/me";
import { TeamBoardPage } from "@/pages/team-board";
import { ProjectBoardPage } from "@/pages/project-board";
import { ValueBoardPage } from "@/pages/value-board";
import { FilesPage } from "@/pages/files";
import { SettingsPage } from "@/pages/settings";
import { LoadingState } from "@/components/states";

// Loads on first visit, so the app's first screen does not carry the release history.
const WhatsNewPage = lazy(() => import("@/pages/whats-new").then((m) => ({ default: m.WhatsNewPage })));
// Carries the metric definitions document: loaded only when someone opens it.
// The tester guide, opened from the Beta label.
const BetaGuidePage = lazy(() => import("@/pages/beta-guide").then((m) => ({ default: m.BetaGuidePage })));
const ReferencePage = lazy(() => import("@/pages/reference").then((m) => ({ default: m.ReferencePage })));

export interface AppRoute {
  /** "/" is the index route; others are paths under the shell. */
  path: string;
  element: ReactElement;
  /** Optional nav metadata — set these only for routes that should appear in a
   *  navbar/sidebar (the shell ships none by default; map over `routes` when you
   *  add one). Omit for detail/utility routes that aren't top-level nav targets. */
  label?: string;
  icon?: LucideIcon;
}

// Single source of truth for routes. Add a page = add ONE entry here.
// `App.tsx` builds <Routes> from this array; when you add a navbar or sidebar,
// map over `routes` (e.g. filter to entries with a `label`) so the router and
// the nav can never drift out of sync. `not-found` is wired in App.tsx.
export const routes: AppRoute[] = [
  // The first visit asks one question; each answer opens a board (ADR-0037). Files & data and Settings sit beside the boards (B5c).
  { path: "/", element: <FirstVisitPage />, label: "Home", icon: HomeIcon },
  { path: "me", element: <MePage /> },
  { path: "team", element: <TeamBoardPage /> },
  { path: "value", element: <ValueBoardPage /> },
  { path: "project", element: <ProjectBoardPage /> },
  { path: "files", element: <FilesPage /> },
  { path: "settings", element: <SettingsPage /> },
  // `/explore` held the old tabs until B5c: an old bookmark opens Files & data, its last default tab.
  { path: "explore", element: <Navigate to="/files" replace /> },
  { path: "reference", element: <Suspense fallback={<LoadingState />}><ReferencePage /></Suspense> },
  { path: "whats-new", element: <Suspense fallback={<LoadingState />}><WhatsNewPage /></Suspense> },
  { path: "beta", element: <Suspense fallback={<LoadingState />}><BetaGuidePage /></Suspense> },
];
