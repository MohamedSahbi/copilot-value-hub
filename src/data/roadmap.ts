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
  { stage: "now", title: "A list of the files you loaded", detail: "Files & data shows each file you loaded in this tab, so you know what the board is built from." },
  { stage: "now", title: "A shorter leader guide", detail: "The questions in \"Before you read this board\" get shorter and easier to read on a phone." },
  { stage: "next", title: "A privacy pack", detail: "A short document for works councils and privacy officers: what is collected, where it goes and what never is." },
  { stage: "next", title: "Score by team on a phone", detail: "One card per team on small screens, instead of a table you scroll sideways." },
  { stage: "next", title: "Clearer notes on mixed usage exports", detail: "When several months of usage are loaded, the note names the oldest export and offers to drop it." },
  { stage: "later", title: "Self-hosted Circles with shared storage", detail: "A company can keep its Circles in its own Azure storage with share links, and later with Entra ID sign-in." },
  { stage: "later", title: "Splitting usage data per team, automated", detail: "Self-hosted copies can split the enterprise usage export per team without doing it by hand." },
  { stage: "later", title: "Other languages", detail: "The app is written in English and ready for translation." },
];
