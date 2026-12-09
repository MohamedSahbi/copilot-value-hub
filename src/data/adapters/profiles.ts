// Profiles into canonical survey rows (ADR-0042, spec section 2): the self-assessment answers, and the stages of
// the AI Engineering Fluency files attached to a profile. Same `Adapter` interface as the usage export.
import { addWarning, isDay, newWarnings, type Adapter, type AdapterResult, type SurveyResponse } from "@/data/canonical";
import { QUESTIONS, type Response } from "@/data/assessment";
import { fluencyOf } from "@/data/fluency";
import { personKey } from "@/data/matching";
import { teamScopeId } from "@/data/scope";

export const SELF_ASSESSMENT = "self-assessment";
export const AI_FLUENCY = "ai-engineering-fluency";

/** The day part of an ISO time, or "" when it isn't a real day. */
function dayOf(iso: string | undefined): string {
  const d = (iso ?? "").slice(0, 10);
  return isDay(d) ? d : "";
}

function who(r: Response): Pick<SurveyResponse, "respondent_key" | "team_key"> {
  const team = r.team.trim();
  return { respondent_key: personKey(r) || null, team_key: team ? teamScopeId(team) : null };
}

/** Questions whose answer is a number, with its range: scales and stars (1 to 5) and typed numbers (their own min and max). */
const NUMERIC = new Map(QUESTIONS.flatMap((q) =>
  q.kind === "scale" || q.kind === "stars" ? [[q.id, [1, 5]] as const] : q.kind === "number" ? [[q.id, [q.min ?? -Infinity, q.max ?? Infinity]] as const] : []));

/** One answer as a row value: a number in range for numeric questions (else dropped), otherwise the text or list as given. */
function valueOf(item: string, v: string | string[]): string | number | string[] | undefined {
  if (Array.isArray(v)) { const list = v.filter((x) => typeof x === "string" && x); return list.length ? list : undefined; }
  const t = typeof v === "string" ? v.trim() : "";
  if (!t) return undefined;
  const range = NUMERIC.get(item);
  if (!range) return t;
  const n = Number(t);
  return Number.isFinite(n) && n >= range[0] && n <= range[1] ? n : undefined;
}

/** Self-assessment answers, one row per answered question. Empty answers are left out, never stored as 0 or "". */
export const selfAssessmentAdapter: Adapter<Response> = {
  tool: SELF_ASSESSMENT,
  fills: { SurveyResponse: ["respondent_key", "team_key", "date", "instrument", "item_id", "value"] },
  read(records): AdapterResult {
    const warnings = newWarnings();
    const surveys: SurveyResponse[] = [];
    for (const r of records) {
      const date = dayOf(r.submittedAt);
      if (!date) { addWarning(warnings, "skipped: a profile without a date"); continue; }
      for (const [item_id, v] of Object.entries(r.answers)) {
        const value = valueOf(item_id, v);
        if (value === undefined) continue;
        surveys.push({ ...who(r), date, instrument: "self_assessment", item_id, value });
      }
    }
    return { activity: [], surveys, warnings };
  },
};

/**
 * The Fluency files on each profile, all machines combined (`fluencyOf`): one row per category stage (1 Skeptic to
 * 4 Strategist) under the category's question id, and `overall` for the overall stage. Dated by the file, or by
 * when it was attached when the file has no date.
 */
export const fluencyAdapter: Adapter<Response> = {
  tool: AI_FLUENCY,
  fills: { SurveyResponse: ["respondent_key", "team_key", "date", "instrument", "item_id", "value"] },
  read(records): AdapterResult {
    const warnings = newWarnings();
    const surveys: SurveyResponse[] = [];
    for (const r of records) {
      const f = fluencyOf(r);
      if (!f) continue;
      const date = dayOf(f.generatedAt) || dayOf(f.importedAt) || dayOf(r.submittedAt);
      if (!date) { addWarning(warnings, "skipped: a Fluency file without a date"); continue; }
      const row = (item_id: string, value: number) => surveys.push({ ...who(r), date, instrument: "fluency_export", item_id, value });
      for (const c of f.categories ?? []) if (c.stage >= 1 && c.stage <= 4) row(c.qid, c.stage);
      if (f.overallStage !== undefined && f.overallStage >= 1 && f.overallStage <= 4) row("overall", f.overallStage);
      if (!f.categories?.length && f.overallStage === undefined) addWarning(warnings, "a Fluency file with no stages (older format)");
    }
    return { activity: [], surveys, warnings };
  },
};

/** Every survey row the loaded profiles give: answers first, then Fluency stages. */
export function surveyRows(records: readonly Response[]): { surveys: SurveyResponse[]; warnings: Record<string, number> } {
  const a = selfAssessmentAdapter.read(records);
  const b = fluencyAdapter.read(records);
  const warnings = newWarnings();
  for (const w of [a.warnings, b.warnings]) for (const [k, n] of Object.entries(w)) addWarning(warnings, k, n);
  return { surveys: [...(a.surveys ?? []), ...(b.surveys ?? [])], warnings };
}
