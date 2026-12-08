// "Coming next" on the What's new page: what is being built, what comes after, and what is further out.
// Plain words for the people who use the app; the developer Backlog stays in docs/planning/plan.md.
// Keep it current: a PR that starts, finishes or plans something a person will see updates this list (AGENTS.md).

export type RoadmapStage = "now" | "next" | "later";

export interface RoadmapItem {
  stage: RoadmapStage;
  title: string;
  /** One sentence on what changes for the person. */
  detail: string;
}

export const STAGE_LABELS: Record<RoadmapStage, { title: string; hint: string }> = {
  now: { title: "Being built", hint: "Work in progress, likely in the next release." },
  next: { title: "Next", hint: "Planned, not started." },
  later: { title: "Later", hint: "Ideas we want to do. They may change." },
};

export const ROADMAP: RoadmapItem[] = [
  { stage: "next", title: "Small teams combined", detail: "Teams under 5 people are combined into one row by default. The Circle can choose a smaller size in Settings." },
  { stage: "next", title: "Start with one question", detail: "The first visit asks what you want to know and opens a board for it: you, your team, value for the investment, or a project." },
  { stage: "next", title: "A Reference page for every number", detail: "Each number on the boards with its definition, formula and the research behind it." },
  { stage: "next", title: "A quicker self-assessment", detail: "Six questions give you a first result; answer the rest when you want a sharper one." },
  { stage: "next", title: "Progress against your own starting point", detail: "Boards show how a team or project changed since its first data, not how it ranks against others." },
  { stage: "later", title: "Cost only when a Circle turns it on", detail: "Costs stay hidden until the Circle switches them on, and members are told when it is." },
  { stage: "later", title: "A board for projects", detail: "A project lead picks repos and people and sees delivery against the project's own baseline." },
  { stage: "later", title: "Delivery data from your own systems", detail: "A small kit turns GitHub or Azure DevOps delivery data into team-week rows for lead time and quality." },
  { stage: "later", title: "A privacy pack", detail: "A short document for works councils and privacy officers: what is collected, where it goes and what never is." },
  { stage: "later", title: "More AI tools than Copilot", detail: "One phase scale for every tool, starting with a simple file any tool can fill." },
  { stage: "later", title: "Self-hosted Circles with shared storage", detail: "A company can keep its Circles in its own Azure storage with share links, and later with Entra ID sign-in." },
  { stage: "later", title: "Other languages", detail: "The app is written in English and ready for translation." },
];
