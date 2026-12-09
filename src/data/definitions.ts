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
  lowConfidence: "Teams under 5 people are marked low confidence: one person's week moves the average a lot. The label never hides anything.",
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
  usageCoverage: "Not in the usage export: Copilot Chat on GitHub.com and GitHub Mobile. GitHub's usage metrics count the editors, Copilot CLI and agent apps.",

  // Investment quadrants
  quadDot: "One dot is one team. A bigger dot means more people.",
  quadUsageExport: "Usage (across): share of the team's matched people who used Copilot on at least one day in the report period. It counts whether people use it, not how much.",
  quadUsageSelf: "Usage (across): team average of the self-reported Credits & usage score. Load the usage export to use real activity instead.",
  quadValue: "Value (up): each person's average of Delivery value and Experience, then averaged over the team. Self-reported.",
  quadSpread: "Grey lines: lowest to highest person in the team. A long line means people work very differently, so look at people, not the average.",
  quadCut: "Dashed lines at 60: a fixed split chosen for this tool, not an industry benchmark.",
  quadSource: "Each team uses the usage export when at least one of its people is matched to it; otherwise its usage is self-reported.",
  quadNoneMatched: "No one in these teams is matched to the usage export, so usage is self-reported for every team. Pair usage logins with profiles in Files & data.",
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

  // Value chain (step 4b)
  people: "People are counted once, with their latest assessment.",
  monthlyCost: "Monthly cost: paid seats times the licence price, plus AI credits times the credit price (or the typed credit total), plus training and practice hours times the hourly cost.",
  seatsActive: "Active seats: people in the usage export with at least one active day. With one team, every login in the export counts; with several teams, only logins matched to a profile can be placed in a team.",
  seatsIdle: "Idle seats: paid seats minus active seats, never below 0. Idle seat cost: idle seats times the licence price.",
  stageChange: "Change in Fluency stage: latest minus previous assessment under the same GitHub handle, on a 1 to 4 scale. It uses the Fluency file's overall stage when both have one, else the average of the six self-rated stages; a file is never compared with a self-rating.",
  trainingVsStage: "Training vs Fluency: one dot per team; across, the team's training hours this month divided by the people who shared; up, the average change in Fluency stage of the people with two assessments.",
  creditsVsOutput: "Credits vs output: one dot per team; across, AI credits per matched person; up, lines added per matched person.",
  creditsPer100: "Credits per 100 lines: the team's AI credits divided by its lines added, times 100, over people who have both numbers.",
  hoursSaved: "Hours saved per week, as a range: under 1 hour counts 0 to 1, 1–2 hours 1 to 2, 2–4 hours 2 to 4, 4–8 hours 4 to 8, more than 8 hours 8 to 12, or the person's own number with 25% either side.",
  roi: "ROI range: value minus cost, divided by cost, for the low, expected and high hours saved. Value is hours saved times 4.33 weeks times the hourly cost. Only people who answered count; nobody is extrapolated.",
  breakEven: "Break-even: the hours each person must save per week to cover the monthly cost, and how many people say they save at least that.",
  roiEstimated: "Estimated: time saved is each person's own estimate. Read the ROI next to the solid numbers beside it, never alone.",
  costsOff: "Costs per team are switched off for this Circle (Settings), so paid seats, training hours and return on investment are not shown.",
  costsOffCard: "Needs costs per team, which are switched off for this Circle (Settings).",
  seatsNoneMatched: "Active seats can't be counted for a team with no one matched to the usage export. Pair usage logins with profiles in Files & data.",
  lens: "Experience lens: answers counted as disagree (1–2), neutral (3) or agree (4–5). Counts, never averages. Teams with fewer than the number of people set in Settings are left out.",
} as const;

export type DefId = keyof typeof DEF;
