// "Coming next" on the What's new page: what is being built, what comes after, and what is further out.
// Plain words for the people who use the app; the developer Backlog stays in docs/planning/plan.md.
// Keep it current (AGENTS.md): a PR that starts or plans something a person will see adds or moves its item here,
// and the PR that ships it removes the item, because What's new lists it under the release from then on.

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
  { stage: "now", title: "The same words and look on every board", detail: "One name for each card, button and file, and the same plain change words and card style, so the boards read as one app." },
  { stage: "next", title: "A quick start for cost, and sharing your result", detail: "Pick a typical developer cost from a few bands, labelled Estimated, and choose each time whether your phase from Where am I with AI? goes to your lead." },
  { stage: "next", title: "One place for developers", detail: "Profile & tips and the full self-assessment move into Where am I with AI?, and the old tabs go, except Files & data and Settings." },
  { stage: "later", title: "A privacy pack", detail: "A short document for works councils and privacy officers: what is collected, where it goes and what never is." },
  { stage: "later", title: "More AI tools than Copilot", detail: "One phase scale for every tool, starting with a simple file any tool can fill." },
  { stage: "later", title: "Self-hosted Circles with shared storage", detail: "A company can keep its Circles in its own Azure storage with share links, and later with Entra ID sign-in." },
  { stage: "later", title: "Other languages", detail: "The app is written in English and ready for translation." },
];
