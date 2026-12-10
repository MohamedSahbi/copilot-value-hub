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
  { stage: "now", title: "Start with one question", detail: "The first visit asks what you want to know and opens a board for it: you, your team, value for the investment, or a project. The boards fill in one by one." },
  { stage: "now", title: "A Reference page for every number", detail: "Each number on the boards with its definition, formula and the research behind it." },
  { stage: "now", title: "Where am I with AI?", detail: "Six questions give you a first result with tips; eight more sharpen it. Load your usage export and AI Fluency file there, and keep it all in your profile file." },
  { stage: "now", title: "Your phase next to GitHub's label", detail: "Where am I with AI? adds your phase per tool beside how GitHub classifies you, your own credits, and a goal only you see." },
  { stage: "now", title: "A board for team leads", detail: "How is my team doing? shows how people move between phases since the team's starting point, who has started, who is ready for a next step, and a card with next steps where a signal needs attention." },
  { stage: "now", title: "Progress against your own starting point", detail: "A team's first usage export now sets its starting point; the boards will show how it changed since then, not how it ranks against others." },
  { stage: "now", title: "A board for projects", detail: "A project lead lists the repositories and people, then sees merged pull requests per person against the project's own start, agent-written pull requests and review time, as totals only." },
  { stage: "next", title: "Five phases of AI use, for every tool", detail: "Your use of each AI tool gets a phase from Not engaged to Orchestrate, shown next to GitHub's own label so you can see where they differ." },
  { stage: "later", title: "Cost only when a Circle turns it on", detail: "Costs stay hidden until the Circle switches them on, and members are told when it is." },
  { stage: "next", title: "Delivery data from your own systems", detail: "Ask Copilot or Claude to make your team's delivery file: a small script reads Azure DevOps (then GitHub) with your own sign-in and writes team-week totals for review time and PR size, with no names." },
  { stage: "later", title: "Gather your files for Where am I with AI?", detail: "The same helper makes your AI Fluency file and collects your profile file and older results in one folder, which you load with one button." },
  { stage: "later", title: "A privacy pack", detail: "A short document for works councils and privacy officers: what is collected, where it goes and what never is." },
  { stage: "later", title: "More AI tools than Copilot", detail: "One phase scale for every tool, starting with a simple file any tool can fill." },
  { stage: "later", title: "Self-hosted Circles with shared storage", detail: "A company can keep its Circles in its own Azure storage with share links, and later with Entra ID sign-in." },
  { stage: "later", title: "Other languages", detail: "The app is written in English and ready for translation." },
];
