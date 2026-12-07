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
}

/** All typed costs of a Circle: one currency label and one set of inputs per team. In memory and the team pack only (ADR-0022). */
export interface Costs { currency: string; teams: Record<string, TeamCosts> }
export const EMPTY_COSTS: Costs = { currency: "", teams: {} };
export const COST_KEYS = ["paidSeats", "licencePrice", "creditPrice", "creditTotal", "trainingHours", "practiceHours", "hourlyCost"] as const satisfies readonly (keyof TeamCosts)[];
