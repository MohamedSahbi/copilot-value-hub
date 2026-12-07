// The wording of every "How this is calculated" panel (ADR-0029).
// Each sentence also appears, word for word, in docs/metric-definitions.md; a unit test checks it.
// Change a sentence in both places at once. Numbers that depend on settings (floors) are added by the panel.

export const DEF = {
  // Self-assessment scores
  rounding: "Person scores, team averages and the overall score are rounded to whole numbers; a team average is taken over its people's rounded scores.",
  answerScore: "Every answer becomes 0–100. Agree scales and stars: 1 is 0, 2 is 25, 3 is 50, 4 is 75, 5 is 100; a reversed statement counts 100 minus that. Choice questions have fixed points per option. The tool checklist adds up its points out of 12, capped at 100.",
  pillarScore: "A person's score for a perspective is the average of their answered questions in it. Switched-off perspectives are left out.",
  teamScore: "A team or selection score is the average of its people's scores.",
  level: "Levels: under 40 Needs support, 40–59 Developing, 60–79 Good, 80 and over Great. Fixed lines chosen for this tool, not a benchmark.",
  selfReported: "Self-reported. It shows how people experience Copilot today, not how well they perform.",
  lowConfidence: "Groups under 5 people are marked low confidence: one person's week moves the average a lot. The label never hides anything.",
  sinceLast: "\"Since last time\" compares with your previous assessment under the same GitHub handle.",
  fairest: "The fairest comparison is you against your own next assessment. Colleagues have different work, roles and months.",
  priorities: "The three perspectives with the lowest average in the current selection.",
  below60: "\"Below 60\" counts people whose own score is under 60, so you see if it is a few people or most of the team.",
  needs: "Most requested support counts the \"What would help most?\" answers.",
  selectionVsAll: "Average per perspective for the current selection, against everyone loaded in this board. Numbers: selection / everyone.",
  stageCounts: "How many people rate themselves at each stage, per category (pre-filled from their AI Fluency file when attached, then confirmed by them). Counted only, no score. Every stage is a normal place to be.",
  timeSavedCounts: "Each person's own estimate, counted. On this panel it is not turned into hours or money: estimates vary with the kind of work and the week.",

  // Usage export
  activeDays: "Active days: days with at least one prompt, generation or acceptance, or with agent, chat, CLI, Copilot app or cloud agent use.",
  credits: "AI credits: the sum of ai_credits_used over the days in the report, rounded to 2 decimals. GitHub counts it for usage analysis, not for invoices.",
  linesAdded: "Lines added: the sum of loc_added_sum, lines added in the editor with Copilot, agent edits included. Lines are activity, not value: deleting code can be the best work of the week.",
  usageMissing: "People without a usage line are left out of these numbers; they never count as zero.",

  // Investment quadrants
  quadDot: "One dot is one team. A bigger dot means more responses.",
  quadUsageExport: "Usage (across): share of the team's matched people who used Copilot on at least one day in the report period. It counts whether people use it, not how much.",
  quadUsageSelf: "Usage (across): team average of the self-reported Credits & usage score. Load the usage export to use real activity instead.",
  quadValue: "Value (up): each person's average of Delivery value and Experience, then averaged over the team. Self-reported.",
  quadSpread: "Grey lines: lowest to highest person in the team. A long line means people work very differently, so look at people, not the average.",
  quadCut: "Dashed lines at 60: a fixed split chosen for this tool, not an industry benchmark.",
  quadContext: "Context first: when half or more of a team say last month had little hands-on engineering or was not typical (admin, leave, new role), low usage is not treated as a problem.",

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
