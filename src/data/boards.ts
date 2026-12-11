// The four boards the first visit opens (ADR-0037, spec docs/specs/boards-and-kpis.md "Boards").
// Each has its own page: `/me` since B1 (`src/pages/me.tsx`), `/team` since B2 (`src/pages/team-board.tsx`), `/project` since B4 (`src/pages/project-board.tsx`), `/value` since B3a (`src/pages/value-board.tsx`).

export type BoardId = "me" | "team" | "value" | "project";

/** The tabs of today's views (`/explore`). */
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
}

export const BOARDS: BoardInfo[] = [
  {
    id: "me", path: "/me", question: "Where am I with AI?", audience: "For developers",
    opensOn: "Where you are, and what to try next. Private to you.",
    tiles: ["Your result from six quick questions", "Your phase: how much work you hand to AI", "Change since last time", "One or two tips for your next step"],
    kpis: ["DEP-01"],
  },
  {
    id: "team", path: "/team", question: "How is my team doing?", audience: "For team leads",
    opensOn: "How your team's journey with AI is going, and the next step.",
    tiles: ["Phases: how much work people hand to AI", "Who has started, and who is ready for a next step", "Time to first review, with PR size", "Reuse and community"],
    kpis: ["DEP-01", "ADO-01", "ADO-03", "OUT-03", "OUT-04", "EXP-05"],
  },
  {
    id: "value", path: "/value", question: "Is AI paying off?", audience: "For VPs and directors",
    opensOn: "Whether AI adds value for what you invest. Each number is the change since your starting point, then the level now.",
    tiles: ["Work delivered per person a week", "Time to ship, with failed releases", "Phases: how much work people hand to AI", "Time people say they save", "Value stories", "Cost, break-even and return (when the Circle shows cost)"],
    kpis: ["OUT-01", "OUT-04", "OC-01", "OC-02", "DEP-01", "EXP-01", "OC-06", "INV-01", "INV-03"],
  },
  {
    id: "project", path: "/project", question: "How is AI helping my project?", audience: "For project leads",
    opensOn: "Whether AI helps this project deliver on time and on quality.",
    tiles: ["Merged pull requests per person against the project's own start", "Share of pull requests an agent wrote", "Time to first review", "Phases: how much work people hand to AI", "Credits of people working here"],
    kpis: ["OUT-01", "OUT-02", "OUT-03", "DEP-01", "INV-05"],
  },
];

export function boardById(id: BoardId): BoardInfo {
  return BOARDS.find((b) => b.id === id)!;
}
