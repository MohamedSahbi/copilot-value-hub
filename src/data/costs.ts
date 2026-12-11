// Typed costs (step 4b, decisions 57 and 58). No imports, so schemas.ts can use it without an import cycle.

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
  /**
   * The yearly band the hourly cost came from, when the lead picked one instead of typing (B3c). Its presence marks the
   * hourly cost Estimated; typing an hourly cost removes it. Never set unless the lead picks a band (ADR-0004, decision 201).
   */
  hourlyBand?: number;
}

/**
 * All typed costs of a Circle: one currency label and one set of inputs per team.
 * `updated` holds when each team's costs were last typed (ISO time), so the newest costs win when packs are loaded.
 * In memory and the team pack only (ADR-0022).
 */
export interface Costs {
  currency: string;
  teams: Record<string, TeamCosts>;
  updated?: Record<string, string>;
  /**
   * The share of saved time that becomes delivered work, 0 to 1 (decisions 119 and 201). Typed by the board's reader on
   * `/value`; no default, so no ROI shows until it is set. One for the Circle, kept with the costs.
   */
  share?: number;
  /** In memory only: the currency label came from the demo, not from the person. Never in a team pack. */
  demoCurrency?: boolean;
}
/**
 * Typical full yearly costs of a developer (salary plus employer costs), in the Circle's currency (B3c, decision 210).
 * A modelling choice like GitHub's salary bands, not payroll data: the lead picks one, nothing is prefilled.
 */
export const COST_BANDS = [60_000, 90_000, 120_000, 160_000] as const;
/** Working hours in a year used to turn a yearly band into an hourly cost: about 220 days of 7.3 hours. */
export const HOURS_PER_YEAR = 1600;
/** The hourly cost of a yearly band, rounded to a whole amount: 120,000 a year is 75 an hour. */
export const hourlyFromYear = (year: number): number => Math.round(year / HOURS_PER_YEAR);
/** A band in words: "120,000 EUR a year". */
export const bandText = (year: number, currency = ""): string => `${year.toLocaleString("en-GB")}${currency.trim() ? ` ${currency.trim()}` : ""} a year`;
/** The band a team's hourly cost came from, or undefined when it was typed (or the band no longer matches it). */
export const bandOf = (c: TeamCosts | undefined): number | undefined => (c?.hourlyBand !== undefined && c.hourlyCost === hourlyFromYear(c.hourlyBand) ? c.hourlyBand : undefined);
/** True when a team's hourly cost came from a band, not typed: it is shown as Estimated. */
export const bandEstimated = (c: TeamCosts | undefined): boolean => bandOf(c) !== undefined;

/**
 * Fills the hourly cost of every team that has none typed with a yearly band, stamped like typed costs; teams with a
 * typed hourly cost keep it. `null` clears what an earlier band filled and leaves typed numbers alone.
 */
export function applyBand(c: Costs, teams: readonly string[], band: number | null, now = new Date().toISOString()): { costs: Costs; filled: string[]; kept: string[] } {
  const next = { ...c.teams }, updated = { ...c.updated };
  const filled: string[] = [], kept: string[] = [];
  for (const t of teams) {
    const cur = Object.hasOwn(next, t) ? next[t] : {};
    const typed = cur.hourlyCost !== undefined && !bandEstimated(cur);
    if (typed) { kept.push(t); continue; }
    const { hourlyCost: _h, hourlyBand: _b, ...rest } = cur;
    void _h; void _b;
    next[t] = band === null ? rest : { ...rest, hourlyCost: hourlyFromYear(band), hourlyBand: band };
    updated[t] = now;
    filled.push(t);
  }
  return { costs: { ...c, teams: next, updated }, filled, kept };
}

export const EMPTY_COSTS: Costs = { currency: "", teams: {} };
export const COST_KEYS = ["paidSeats", "licencePrice", "creditPrice", "creditTotal", "trainingHours", "practiceHours", "hourlyCost"] as const satisfies readonly (keyof TeamCosts)[];

// ISO 8601 only: a date (read as UTC) or a date and time with Z or an offset. A time with no zone would be read
// in the browser's own time zone, so two leads in different places would order the same stamps differently.
const STAMP_RE = /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:\d{2}))?$/;

/** A stamp as a time, or undefined when it is missing or not an ISO 8601 date: a bad stamp counts as missing. */
export const stampTime = (s: string | undefined): number | undefined => {
  const n = s && STAMP_RE.test(s) ? Date.parse(s) : NaN;
  return Number.isFinite(n) ? n : undefined;
};

const own = <T,>(o: Record<string, T> | undefined, k: string): T | undefined => (o && Object.hasOwn(o, k) ? o[k] : undefined);

/**
 * Costs after loading a team pack. Per team, the costs typed most recently win: costs typed on this page
 * are stamped when typed, a pack's by its own stamp or else the pack's `createdAt`. Loading last month's
 * pack for history (ADR-0012) never replaces this month's numbers, and loading packs in any order gives the same result.
 * Clearing a team's costs is stamped too, so an older pack does not fill a team that was emptied on purpose.
 */
export function mergeCosts(current: Costs, incoming: Costs, packCreatedAt = ""): { costs: Costs; updated: string[]; kept: string[]; cleared: string[] } {
  const filled = (c: TeamCosts | undefined) => !!c && Object.keys(c).length > 0;
  const updated: string[] = [], kept: string[] = [], cleared: string[] = [];
  const teams = new Map(Object.entries(current.teams));
  const stamps = new Map(Object.entries(current.updated ?? {}));
  for (const [t, v] of Object.entries(incoming.teams)) {
    const ownStamp = own(incoming.updated, t);
    // An empty team with its own stamp was cleared on purpose: that clear competes like typed costs. Without a stamp it is nothing.
    if (!filled(v) && stampTime(ownStamp) === undefined) continue;
    const inStamp = stampTime(ownStamp) !== undefined ? ownStamp : stampTime(packCreatedAt) !== undefined ? packCreatedAt : undefined;
    const inAt = stampTime(inStamp) ?? -Infinity, curAt = stampTime(stamps.get(t)) ?? -Infinity;
    // A team on this page counts when it has costs, or a stamp from clearing them (so an older pack never fills it again).
    const curHeld = filled(teams.get(t)) || curAt > -Infinity;
    if (!curHeld && !filled(v)) {
      // Nothing here to clear, but keep the clear and its stamp, so an older pack loaded later does not fill the team.
      teams.set(t, {});
      stamps.set(t, inStamp!);
      cleared.push(t);
      continue;
    }
    if (!curHeld || inAt > curAt) {
      teams.set(t, v);
      if (inStamp) stamps.set(t, inStamp); else stamps.delete(t);
      (filled(v) ? updated : cleared).push(t);
    }
    else kept.push(t);
  }
  // Maps, then Object.fromEntries: a team called "__proto__" stays an ordinary key (ADR-0027).
  // The share is the page reader's own assumption: a pack's share only fills a page that has none yet.
  const share = current.share ?? incoming.share;
  return { costs: { currency: current.currency || incoming.currency, teams: Object.fromEntries(teams), updated: Object.fromEntries(stamps), ...(share !== undefined ? { share } : {}) }, updated, kept, cleared };
}

/** True when a pack's costs hold a typed cost, a stamped clear or the share of saved time: each can change the page. */
export function hasCostsOrClears(c: Costs): boolean {
  return hasCosts(c) || c.share !== undefined || Object.keys(c.teams).some((t) => stampTime(own(c.updated, t)) !== undefined);
}

/** A share of saved time from a number typed as a percentage: 1 to 100 becomes 0.01 to 1; anything else is no share. */
export function shareFromPercent(x: number): number | undefined {
  return Number.isFinite(x) && x >= 1 && x <= 100 ? Math.round(x) / 100 : undefined;
}

/** The share as the box shows it: 0.5 is "50", none is empty. */
export function shareText(share: number | undefined): string {
  return share !== undefined ? String(Math.round(share * 100)) : "";
}

/**
 * What the share box shows after the stored share changed. A share from outside (a team pack loaded) replaces the
 * box, but what the person is typing stays: a valid number that is already the share, or a number not yet valid
 * (the stored share is then empty, and the box keeps it so they can correct it).
 */
export function shareBoxAfter(text: string, share: number | undefined): string {
  const typed = text.trim() === "" ? undefined : shareFromPercent(Number(text));
  if (typed === share) return text;
  if (share === undefined && text.trim() !== "" && typed === undefined) return text;
  return shareText(share);
}

/** True when at least one team has a typed cost. */
export function hasCosts(c: Costs): boolean {
  return Object.values(c.teams).some((t) => Object.keys(t).length > 0);
}

/**
 * The different currency labels among this page's and the loaded packs', page first, each once ("eur" and "EUR" are one).
 * Two or more means the page must ask: costs are never converted (PR #27 review).
 */
export function currencyChoices(page: string, packs: Iterable<string>): string[] {
  const out: string[] = [];
  for (const c of [page, ...packs]) {
    const t = c.trim();
    if (t && !out.some((o) => sameCurrency(o, t))) out.push(t);
  }
  return out;
}

/** Two currency labels name the same currency ("eur" and " EUR "). An empty label matches anything. */
export function sameCurrency(a: string, b: string): boolean {
  const x = a.trim().toUpperCase(), y = b.trim().toUpperCase();
  return !x || !y || x === y;
}
