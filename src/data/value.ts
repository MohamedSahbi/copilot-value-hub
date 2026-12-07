// Value chain formulas for step 4b: costs, seats, stage change, output and ROI.
// Every formula here is defined in docs/metric-definitions.md, part 2 (ADR-0029). The period is one month.
import type { Response } from "@/data/assessment";
import { STAGE_VALUES, fluencyOf } from "@/data/fluency";
import type { UserMetric } from "@/data/files";

export const WEEKS_PER_MONTH = 4.33;

/** Hours saved per week from the d1 answer: [low, expected, high] (decision 59). */
export const HOURS_BANDS: Record<string, readonly [number, number, number]> = {
  "0": [0, 0, 0],
  lt1: [0, 0.5, 1],
  "1-2": [1, 1.5, 2],
  "2-4": [2, 3, 4],
  "4-8": [4, 6, 8],
  "8+": [8, 10, 12],
};
/** Answer id of "About how many?" under "More than 8 hours". */
export const HOURS_EXACT_ID = "d1x";
export const HOURS_EXACT_MIN = 8;
export const HOURS_EXACT_MAX = 40;

export type Range = readonly [low: number, expected: number, high: number];

/** A person's hours saved per week as a range, or null when they didn't answer d1. */
export function hoursSaved(r: Pick<Response, "answers">): Range | null {
  const band = r.answers.d1;
  if (typeof band !== "string" || !(band in HOURS_BANDS)) return null;
  if (band === "8+") {
    const n = Number(r.answers[HOURS_EXACT_ID]);
    if (Number.isFinite(n) && n >= HOURS_EXACT_MIN && n <= HOURS_EXACT_MAX) return [n * 0.75, n, n * 1.25];
  }
  return HOURS_BANDS[band];
}

/** What the lead types per team, for one month (decisions 57, 58). Undefined = not typed in. */
export interface TeamCosts {
  paidSeats?: number;
  licencePrice?: number;
  /** Price per AI credit; used with credits from the usage export. */
  creditPrice?: number;
  /** The month's credit cost as one amount, when there is no usage export. */
  creditTotal?: number;
  trainingHours?: number;
  practiceHours?: number;
  hourlyCost?: number;
}

export interface CostBreakdown { licence: number; credits: number; training: number; practice: number; total: number }
export type Missing = "paid seats" | "licence price" | "credit price or total" | "training hours" | "practice time" | "hourly cost";

const ok = (n: number | undefined): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0;

/** The month's cost, or the inputs still missing. `creditsUsed` is the sum of `ai_credits_used` when the export is loaded. */
export function monthlyCost(c: TeamCosts, creditsUsed?: number): { cost: CostBreakdown } | { missing: Missing[] } {
  const missing: Missing[] = [];
  if (!ok(c.paidSeats)) missing.push("paid seats");
  if (!ok(c.licencePrice)) missing.push("licence price");
  const credits = ok(creditsUsed) && ok(c.creditPrice) ? creditsUsed * c.creditPrice : ok(c.creditTotal) ? c.creditTotal : undefined;
  if (credits === undefined) missing.push("credit price or total");
  if (!ok(c.trainingHours)) missing.push("training hours");
  if (!ok(c.practiceHours)) missing.push("practice time");
  if (!ok(c.hourlyCost)) missing.push("hourly cost");
  if (missing.length) return { missing };
  const licence = c.paidSeats! * c.licencePrice!;
  const training = c.trainingHours! * c.hourlyCost!;
  const practice = c.practiceHours! * c.hourlyCost!;
  return { cost: { licence, credits: credits!, training, practice, total: licence + credits! + training + practice } };
}

/** Paid vs active seats. Active = matched people with 1+ active day (usage export). */
export function seats(paid: number, metrics: (UserMetric | undefined)[], licencePrice?: number) {
  const active = metrics.filter((m) => (m?.activeDays ?? 0) > 0).length;
  const idle = Math.max(0, paid - active);
  return { paid, active, idle, idleCost: ok(licencePrice) ? idle * licencePrice : undefined, moreActiveThanPaid: active > paid };
}

export interface Roi {
  people: number;
  value: Range;
  roi: Range;
  /** Hours each person must save per week to cover the month's cost. */
  breakEven: number;
  /** People whose expected hours saved are at or above break-even. */
  aboveBreakEven: number;
}

/** ROI as a range (ADR-0004, decision 60). Only people who answered d1 count; no extrapolation. Null without cost, hourly cost or people. */
export function roiRange(people: Pick<Response, "answers">[], cost: number, hourlyCost: number): Roi | null {
  const hours = people.map(hoursSaved).filter((h): h is Range => h !== null);
  if (!hours.length || !(cost > 0) || !(hourlyCost > 0)) return null;
  const value = [0, 1, 2].map((i) => hours.reduce((sum, h) => sum + h[i], 0) * WEEKS_PER_MONTH * hourlyCost) as unknown as Range;
  const roi = value.map((v) => (v - cost) / cost) as unknown as Range;
  const breakEven = cost / (hours.length * WEEKS_PER_MONTH * hourlyCost);
  return { people: hours.length, value, roi, breakEven, aboveBreakEven: hours.filter((h) => h[1] >= breakEven).length };
}

/** Fluency stage 1–4: the Fluency file's overall stage, else the mean of the six self-rated stages. */
export function stageOf(r: Response): { stage: number; source: "fluency" | "self" } | null {
  const f = fluencyOf(r)?.overallStage;
  if (typeof f === "number" && f >= 1 && f <= 4) return { stage: f, source: "fluency" };
  const self = ["f1", "f2", "f3", "f4", "f5", "f6"]
    .map((id) => STAGE_VALUES.indexOf(r.answers[id] as (typeof STAGE_VALUES)[number]) + 1)
    .filter((n) => n > 0);
  return self.length ? { stage: self.reduce((a, b) => a + b, 0) / self.length, source: "self" } : null;
}

/** Change in stage per person with two assessments under the same handle: latest minus previous. */
export function stageChanges(records: Response[]): { handle: string; team: string; change: number }[] {
  const byHandle = new Map<string, Response[]>();
  for (const r of records) {
    const h = r.handle?.trim().toLowerCase();
    if (h) byHandle.set(h, [...(byHandle.get(h) ?? []), r]);
  }
  const out: { handle: string; team: string; change: number }[] = [];
  for (const [handle, list] of byHandle) {
    if (list.length < 2) continue;
    const [prev, last] = [...list].sort((a, b) => a.submittedAt.localeCompare(b.submittedAt)).slice(-2);
    const a = stageOf(prev), b = stageOf(last);
    // Compare like with like: a Fluency stage against a self-rated one is not a change.
    if (a && b && a.source === b.source) out.push({ handle, team: last.team, change: Math.round((b.stage - a.stage) * 100) / 100 });
  }
  return out;
}

/** Credits per 100 lines added, or null when either is missing or no lines were added. */
export function creditsPer100Lines(metrics: (UserMetric | undefined)[]): number | null {
  const withBoth = metrics.filter((m): m is UserMetric => m?.credits !== undefined && m.locAdded !== undefined);
  const lines = withBoth.reduce((s, m) => s + m.locAdded!, 0);
  if (!withBoth.length || lines === 0) return null;
  return Math.round((withBoth.reduce((s, m) => s + m.credits!, 0) / lines) * 100 * 100) / 100;
}
