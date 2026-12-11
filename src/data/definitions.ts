// The wording of every "How this is calculated" panel (ADR-0029).
// Each sentence also appears, word for word, in docs/metric-definitions.md; a unit test checks it.
// Change a sentence in both places at once. Numbers that depend on settings (floors) are added by the panel.

export const DEF = {
  // Usage export
  activeDays: "Active days: days with at least one prompt, generation or acceptance, or with agent, chat, CLI, Copilot app or cloud agent use.",
  credits: "AI credits: the sum of ai_credits_used over the days in the report, rounded to 2 decimals. GitHub counts it for usage analysis, not for invoices.",
  linesAdded: "Lines added: the sum of loc_added_sum, lines added in the editor with Copilot, agent edits included. Lines are activity, not value: deleting code can be the best work of the week.",
  usageMissing: "People without a usage line are left out of these numbers; they never count as zero.",
  usageCoverage: "Not in the usage export: Copilot Chat on GitHub.com and GitHub Mobile. GitHub's usage metrics count the editors, Copilot CLI and agent apps.",

  // Fluency
  fluencySource: "Stages and tips are the extension's own scoring from local Copilot session logs, last 30 days, one file per machine. Work outside Copilot, or on a machine with no file, is not included.",
  fluencyMerge: "Several files are added together: counts add up, rates are weighted by sessions, and each category shows the highest stage. The files cover the same days, so they can't be split by day.",
  modelStyle: "Model behaviour: model loyalist when one model is used, or fewer than 15% of sessions switch and sessions use under 1.3 models on average; otherwise model explorer when 40% or more of sessions switch or 6 or more models are used; otherwise Mixed. None of these is better; they suit different work.",
  rightFirstTime: "Edits right first time: edit turns needing no retry or self-correction, divided by all edit turns.",
  fluencyKept: "Kept from the file: stages, evidence lines, tips and counts. Dropped: prompts, file paths, repo names, timings per tool.",
  teamStages: "Counts people per stage as scored by the extension, only for those who attached a file. People without a file are not counted as low.",
  reposWithInstructions: "Repos with instructions adds up each person's \"x of y repos\"; the same repo can be counted by two people.",
  fluencyWindow: "The file covers the last 30 days on one machine. A light month or work on another machine shows up as lower stages; read it next to the work-context panel.",
} as const;

export type DefId = keyof typeof DEF;
