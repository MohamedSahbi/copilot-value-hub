// Usage rows and file limits, without zod, so the first screen loads without the file readers (step 5 bundle split).
import { isDay } from "@/data/canonical";
import { handleKey } from "@/data/matching";

/** Largest profile, team pack, CSV or Fluency file read, in MB. Usage exports can be bigger (streamed). */
export const MAX_FILE_MB = 20;
export const MAX_USAGE_MB = 500;
/** True when the file is over the limit, so it is not read at all. */
export function tooBig(file: { size: number }, mb = MAX_FILE_MB): boolean {
  return file.size > mb * 1024 * 1024;
}

export interface UserMetric {
  login: string;
  days: number;
  activeDays: number;
  /** Sum of `user_initiated_interaction_count`. Left out when the export has no such field: missing is never 0. */
  interactions?: number;
  /** Sum of `code_generation_activity_count`. Left out when missing. */
  generations?: number;
  /** Sum of `code_acceptance_activity_count`. Left out when missing. */
  acceptances?: number;
  /** True on any day with agent edits written to files or the cloud agent (ADR-0047). Agent mode in chat counts as chat. */
  usedAgent: boolean;
  usedChat: boolean;
  lastDay: string;
  /** The earliest `day` of the person's lines (YYYY-MM-DD). Left out in packs made before it was read. */
  firstDay?: string;
  /** Sum of `ai_credits_used`. */
  credits?: number;
  /** Sum of `loc_added_sum`: lines added in the editor, agent edits included. */
  locAdded?: number;
  /** Sum of `loc_suggested_to_add_sum`. */
  locSuggested?: number;
  /** Days with agent edits written to files (`agent_edit` in `totals_by_feature`) or the cloud agent (`used_copilot_cloud_agent`, or the older `used_copilot_coding_agent`). Agent mode in chat is chat (ADR-0047). */
  agentDays?: number;
  usedCli?: boolean;
  usedCloudAgent?: boolean;
  /** `used_copilot_code_review_active` on any day. */
  usedCodeReview?: boolean;
  /** Highest daily `distinct_skill_use_count`: a lower bound for the period. */
  skills?: number;
  /** Highest daily `distinct_mcp_use_count`. */
  mcpServers?: number;
  /** Highest daily `distinct_custom_agent_use_count`. */
  customAgents?: number;
  /** Set by `matchUsage`: the profile handle this row belongs to. Never saved. */
  matchKey?: string;
  /** The usage export this row was read from, so the period note can name the oldest one. Memory only, never saved. */
  file?: string;
}

/**
 * The usage row for a profile handle. Rows that were matched (see `matchUsage`) carry the
 * profile's handle key in `matchKey`; others match on the lowercased login.
 */
export function metricFor(metrics: UserMetric[], handle?: string): UserMetric | undefined {
  const h = handleKey(handle);
  if (!h) return undefined;
  return metrics.find((m) => (m.matchKey ?? handleKey(m.login)) === h);
}

/** What counts as "about a month" for an export (decision 58): GitHub's 28-day report fits, so does a calendar month. */
export const MONTH_DAYS = { min: 21, max: 42 } as const;


/**
 * The days the usage export covers, from the earliest first day to the latest last day of the rows that say both
 * (the demo's invented rows and older packs do not, so they never stretch it). Undefined when no row says.
 */
export function usagePeriod(metrics: readonly UserMetric[]): { first: string; last: string; days: number; aboutAMonth: boolean } | undefined {
  let first = "", last = "";
  for (const m of metrics) {
    if (!m.firstDay || !isDay(m.firstDay) || !isDay(m.lastDay)) continue;
    if (!first || m.firstDay < first) first = m.firstDay;
    if (m.lastDay > last) last = m.lastDay;
  }
  if (!first) return undefined;
  const days = Math.round((Date.parse(`${last}T00:00:00Z`) - Date.parse(`${first}T00:00:00Z`)) / 86_400_000) + 1;
  if (!Number.isFinite(days) || days < 1) return undefined;
  return { first, last, days, aboutAMonth: days >= MONTH_DAYS.min && days <= MONTH_DAYS.max };
}

/**
 * When rows come from more than one usage export, the export whose rows start earliest, with its days.
 * A person missing from a newer export keeps their rows from the older one, which stretches the period (PR #34 review).
 */
export function oldestExport(metrics: readonly UserMetric[]): { file: string; first: string; last: string } | undefined {
  const byFile = new Map<string, { first: string; last: string }>();
  for (const m of metrics) {
    if (!m.file || !m.firstDay || !isDay(m.firstDay) || !isDay(m.lastDay)) continue;
    const cur = byFile.get(m.file);
    byFile.set(m.file, { first: !cur || m.firstDay < cur.first ? m.firstDay : cur.first, last: !cur || m.lastDay > cur.last ? m.lastDay : cur.last });
  }
  if (byFile.size < 2) return undefined;
  const [file, days] = [...byFile].sort((a, b) => a[1].first.localeCompare(b[1].first) || a[0].localeCompare(b[0]))[0];
  return { file, ...days };
}
