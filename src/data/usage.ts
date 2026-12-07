// Usage rows and file limits, without zod, so the first screen loads without the file readers (step 5 bundle split).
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
  usedAgent: boolean;
  usedChat: boolean;
  lastDay: string;
  /** Sum of `ai_credits_used`. */
  credits?: number;
  /** Sum of `loc_added_sum`: lines added in the editor, agent edits included. */
  locAdded?: number;
  /** Sum of `loc_suggested_to_add_sum`. */
  locSuggested?: number;
  /** Days with `used_agent` or `used_copilot_cloud_agent` (or the older `used_copilot_coding_agent`). */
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

