// The four boards the first visit opens (ADR-0037, spec docs/specs/boards-and-kpis.md "Boards").
// Each is a placeholder until its own step ships: `/me` has its own page since B1 (`src/pages/me.tsx`), `/team` since B2 (`src/pages/team-board.tsx`), `/project` since B4 (`src/pages/project-board.tsx`); B3 `/value` follows.

export type BoardId = "me" | "team" | "value" | "project";

/** The tabs of today's views (`/explore`) that a board can point to until it has its own tiles. */
export const EXPLORE_TABS = ["board", "invest", "fill", "profile", "split", "settings", "data"] as const;
export type ExploreTab = (typeof EXPLORE_TABS)[number];

export interface BoardInfo {
  id: BoardId;
  path: `/${BoardId}`;
  /** The answer on the first visit, and the board's heading. */
  question: string;
  /** Who it is for, in a few words. */
  audience: string;
  /** What the board opens on. */
  opensOn: string;
  /** The headline tiles it will show, in plain words. */
  tiles: string[];
  /** The KPIs behind those tiles, linked to the Reference page. */
  kpis: string[];
  /** Where today's views already answer part of the question. `needsData`: the tab is empty until something is loaded. */
  meanwhile: { label: string; tab: ExploreTab; needsData?: boolean };
  /** The tab "Try the demo" opens, to picture this board with invented data (Mohamed, 8 Dec). */
  demoTab: ExploreTab;
}

export const BOARDS: BoardInfo[] = [
  {
    id: "me", path: "/me", question: "Where am I with AI?", audience: "For developers",
    opensOn: "Where you are, and what to try next. Private to you.",
    tiles: ["Your result from six quick questions", "Your phase: how much work you hand to AI", "Change since last time", "One or two tips for your next step"],
    kpis: ["DEP-01"],
    meanwhile: { label: "Start the self-assessment", tab: "fill" },
    demoTab: "profile",
  },
  {
    id: "team", path: "/team", question: "How is my team doing?", audience: "For team leads",
    opensOn: "How your team's journey with AI is going, and the next step.",
    tiles: ["Movement between phases", "Who has started, and who is ready for a next step", "Time to first review, with PR size", "Reuse and community"],
    kpis: ["DEP-01", "ADO-01", "ADO-03", "OUT-03", "OUT-04", "EXP-05"],
    meanwhile: { label: "Open the Team board", tab: "board", needsData: true },
    demoTab: "board",
  },
  {
    id: "value", path: "/value", question: "Is AI paying off?", audience: "For VPs and directors",
    opensOn: "Whether AI adds value for what you invest, and what to improve.",
    tiles: ["Merged PRs per active developer", "Lead time, with change failure rate", "Value stories", "Time saved", "Movement between phases"],
    kpis: ["OUT-01", "OC-01", "OC-02", "OC-06", "EXP-01", "DEP-01"],
    meanwhile: { label: "Open Investment", tab: "invest", needsData: true },
    demoTab: "invest",
  },
  {
    id: "project", path: "/project", question: "How is AI helping my project?", audience: "For project leads",
    opensOn: "Whether AI helps this project deliver on time and on quality.",
    tiles: ["Merged pull requests per person against the project's own start", "Share of pull requests an agent wrote", "Time to first review", "Phases of the people on the project", "Credits of people working here"],
    kpis: ["OUT-01", "OUT-02", "OUT-03", "DEP-01", "INV-05"],
    meanwhile: { label: "Load your own files", tab: "data" },
    demoTab: "board",
  },
];

export function boardById(id: BoardId): BoardInfo {
  return BOARDS.find((b) => b.id === id)!;
}
