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
} as const;

export type DefId = keyof typeof DEF;
