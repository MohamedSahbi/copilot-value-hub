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
  { stage: "next", title: "Changes from your beta feedback", detail: "What testers find unclear or missing comes first, before new boards. The old version goes once the feedback is in." },
  { stage: "now", title: "Lead time and failed deployments from the kit", detail: "The delivery kit also counts deployments to production, so \"Is AI paying off?\" shows lead time and change failure rate without filling them by hand." },
  { stage: "later", title: "GitHub phase split", detail: "On \"Is AI paying off?\", merged PRs split by GitHub's phases (Code-first, Agent-first, Multi-agent) from GitHub's organisation report, beside the delivery file's number." },
  { stage: "later", title: "A privacy pack", detail: "A short document for works councils and privacy officers: what is collected, where it goes and what never is." },
  { stage: "later", title: "More AI tools than Copilot", detail: "One phase scale for every tool, starting with a simple file any tool can fill." },
  { stage: "later", title: "Self-hosted Circles with shared storage", detail: "A company can keep its Circles in its own Azure storage with share links, and later with Entra ID sign-in." },
  { stage: "later", title: "Other languages", detail: "The app is written in English and ready for translation." },
];
