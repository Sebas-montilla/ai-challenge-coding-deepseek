import type { Plan } from './plan.types';

export interface ProrationInput {
  currentPlan: Plan;
  newPlan: Plan;
  /** ISO date the change becomes effective. */
  changeDate: string;
  /** Total days in the current billing period. */
  daysInPeriod: number;
  /** Days remaining in the period from changeDate (exclusive). */
  daysRemaining: number;
}

export interface ProrationResult {
  /** Unused portion of the current plan to credit (in cents, >= 0). */
  creditCents: number;
  /** Charge for the new plan over the remaining days (in cents, >= 0). */
  chargeCents: number;
  /** Net adjustment (positive = additional charge, negative = credit). */
  netCents: number;
  effectiveDate: string;
  rationale: string;
}
