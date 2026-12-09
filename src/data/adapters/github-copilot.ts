// GitHub Copilot usage metrics (the per-user 1-day NDJSON export) into canonical rows (ADR-0042, spec section 3).
// Field names checked on 8 Dec 2026 against GitHub's field reference, example schema and AI adoption phases pages
// (V-01 to V-03, decision log). Nothing here guesses a field: a missing field gives no surface, never a zero.
import { addWarning, isDay, newWarnings, type Adapter, type AdapterResult, type Surface, type ToolActivityDay, type Warnings } from "@/data/canonical";

export const GITHUB_COPILOT = "github-copilot";

/**
 * Top-level fields of a per-user record in GitHub's reference, plus the older login fields this hub has always read.
 * Anything else is read nowhere and listed in the warnings (AT-12). Every `totals_by_*` breakdown is known.
 */
const KNOWN = new Set([
  "day", "report_start_day", "report_end_day", "enterprise_id", "organization_id", "user_id", "user_login", "login", "user", "ai_credits_used",
  "user_initiated_interaction_count", "code_generation_activity_count", "code_acceptance_activity_count",
  "loc_suggested_to_add_sum", "loc_suggested_to_delete_sum", "loc_added_sum", "loc_deleted_sum", "pull_requests",
  "used_agent", "used_chat", "used_cli", "used_copilot_app", "used_local_byok", "used_copilot_coding_agent",
  "used_copilot_cloud_agent", "used_copilot_code_review_active", "used_copilot_code_review_passive", "used_vscode_agent",
  "client_telemetry_present", "usage_metrics_requirements", "ai_adoption_phase", "distinct_skill_use_count",
  "distinct_custom_agent_use_count", "distinct_mcp_use_count", "distinct_slash_cmd_use_count", "distinct_plugin_use_count",
]);
const isKnown = (f: string) => KNOWN.has(f) || f.startsWith("totals_by_");
/** The most unknown field names listed by name; more are counted under one line. */
const MAX_UNKNOWN_NAMES = 10;
const FIELD_NAME = /^[A-Za-z0-9_]{1,60}$/;

/** `used_*` flags and the surface each one adds. Null or missing adds nothing. */
const FLAGS: readonly (readonly [string, Surface])[] = [
  ["used_chat", "chat"],
  // Agent mode in the chat panel and the VS Code Agents window are conversations; they count as chat. Pair needs
  // agent edits written to files (`agent_edit` below), as in GitHub's phases (decision 152, ADR-0047).
  ["used_agent", "chat"],
  ["used_vscode_agent", "chat"],
  ["used_cli", "cli"],
  // Two names for the same value: read either.
  ["used_copilot_cloud_agent", "cloud_agent"],
  ["used_copilot_coding_agent", "cloud_agent"],
  ["used_copilot_code_review_active", "code_review_active"],
  ["used_copilot_code_review_passive", "code_review_passive"],
  ["used_copilot_app", "app"],
];

const COUNTS = ["code_generation_activity_count", "user_initiated_interaction_count", "code_acceptance_activity_count", "loc_added_sum", "loc_suggested_to_add_sum"];

/** True when a `totals_by_feature` entry for `feature` shows any activity that day. Null with no `totals_by_feature`. */
export function usedFeature(o: Record<string, unknown>, feature: string): boolean | null {
  const list = o.totals_by_feature;
  if (!Array.isArray(list)) return null;
  return list.some((e) => {
    if (!e || typeof e !== "object") return false;
    const f = e as Record<string, unknown>;
    return f.feature === feature && COUNTS.some((c) => typeof f[c] === "number" && (f[c] as number) > 0);
  });
}

/**
 * Inline completions: a `totals_by_feature` entry with `feature: "code_completion"` and any activity that day (V-02).
 * Null when the record has no `totals_by_feature` at all, so "no signal" stays apart from "not used".
 */
export function usedCompletion(o: Record<string, unknown>): boolean | null {
  return usedFeature(o, "code_completion");
}

/** GitHub's own phase label, for example "Phase 2" or "No Cohort". Null when the record has none. */
export function vendorPhase(o: Record<string, unknown>): string | null {
  const p = o.ai_adoption_phase;
  if (typeof p === "string") return p.trim().slice(0, 40) || null;
  if (p && typeof p === "object") {
    const { phase, phase_number: n } = p as Record<string, unknown>;
    if (typeof phase === "string" && phase.trim()) return phase.trim().slice(0, 40);
    if (typeof n === "number" && [1, 2, 3].includes(n)) return `Phase ${n}`;
  }
  return null;
}

function loginOf(o: Record<string, unknown>): string {
  const u = o.user;
  const raw = [o.user_login, o.login, typeof u === "string" ? u : (u as { login?: unknown } | null)?.login].find((x) => typeof x === "string" && x.trim());
  return typeof raw === "string" ? raw.trim().replace(/^@/, "").toLowerCase().slice(0, 60) : "";
}

/** One record into one canonical day, or the reason it was skipped. */
export function toActivityDay(o: Record<string, unknown>, w: Warnings, unknown: Set<string>): ToolActivityDay | null {
  for (const f of Object.keys(o)) if (!isKnown(f)) unknown.add(f);
  const person_key = loginOf(o);
  if (!person_key) { addWarning(w, "skipped: a line without a login"); return null; }
  if (!isDay(o.day)) { addWarning(w, "skipped: a line without a day"); return null; }
  const surfaces = new Set<Surface>();
  for (const [f, s] of FLAGS) if (o[f] === true) surfaces.add(s);
  // Code review also shows as `totals_by_feature` entries "code_review_active" and "code_review_passive", values
  // GitHub's field reference lists (decision 154). `totals_by_client` "code_review" is not used (decision 153).
  if (usedFeature(o, "code_review_active")) surfaces.add("code_review_active");
  if (usedFeature(o, "code_review_passive")) surfaces.add("code_review_passive");
  // Null means no signal, not false (AT-01): say so, add nothing. Real exports seen on 9 Dec had no code review
  // flags at all, and a feature missing from `totals_by_feature` is "not reported", not "not used".
  if (typeof o.used_copilot_code_review_active !== "boolean" && typeof o.used_copilot_code_review_passive !== "boolean"
    && !surfaces.has("code_review_active") && !surfaces.has("code_review_passive")) addWarning(w, "no code review signal on some days");
  const completion = usedCompletion(o);
  if (completion) surfaces.add("completion");
  // Agent edits written to files: Pair, and GitHub's Phase 1 (decision 152, ADR-0047; in GitHub's field reference, V-17).
  if (usedFeature(o, "agent_edit")) surfaces.add("ide_agent");
  if (completion === null) addWarning(w, "no completion signal on some days (no totals_by_feature)");
  const credits = typeof o.ai_credits_used === "number" && Number.isFinite(o.ai_credits_used) && o.ai_credits_used >= 0 ? o.ai_credits_used : null;
  return { person_key, tool: GITHUB_COPILOT, date: o.day, surfaces: [...surfaces], credits_used: credits, vendor_phase: vendorPhase(o) };
}

/** Adds the names of fields no adapter reads, so a new GitHub field is noticed and never silently lost. */
export function warnUnknown(w: Warnings, unknown: Iterable<string>): void {
  const names = [...unknown].filter((f) => FIELD_NAME.test(f)).sort();
  for (const f of names.slice(0, MAX_UNKNOWN_NAMES)) addWarning(w, `field not read: ${f}`);
  if (names.length > MAX_UNKNOWN_NAMES) addWarning(w, "more fields not read", names.length - MAX_UNKNOWN_NAMES);
}

export const githubCopilotAdapter: Adapter = {
  tool: GITHUB_COPILOT,
  fills: { ToolActivityDay: ["person_key", "tool", "date", "surfaces", "credits_used", "vendor_phase"] },
  read(records): AdapterResult {
    const warnings = newWarnings();
    const unknown = new Set<string>();
    const byDay = new Map<string, ToolActivityDay>();
    for (const o of records) {
      const d = toActivityDay(o, warnings, unknown);
      // The same person and day twice in one file: the later line wins.
      if (d) byDay.set(`${d.person_key}|${d.date}`, d);
    }
    warnUnknown(warnings, unknown);
    return { activity: [...byDay.values()], warnings };
  },
};
