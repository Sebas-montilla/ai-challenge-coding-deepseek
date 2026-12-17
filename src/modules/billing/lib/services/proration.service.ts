import type { ProrationInput, ProrationResult } from '../types/proration.types';

export function prorateAmount(amountCents: number, daysUsed: number, daysInPeriod: number): number {
  if (daysInPeriod <= 0) return 0;

  const ratio = Math.min(Math.max(daysUsed / daysInPeriod, 0), 1);
  return Math.round(amountCents * ratio);
}

export function computeProration(input: ProrationInput): ProrationResult {
  const { currentPlan, newPlan, changeDate, daysInPeriod, daysRemaining } = input;

  if (daysInPeriod <= 0) {
    throw new Error('daysInPeriod must be greater than zero');
  }

  const daysUsed = daysInPeriod - daysRemaining;
  const currentConsumedCents = prorateAmount(currentPlan.basePriceCents, daysUsed, daysInPeriod);
  const currentUnusedCents = currentPlan.basePriceCents - currentConsumedCents;
  const newPlanChargeCents = prorateAmount(newPlan.basePriceCents, daysRemaining, daysInPeriod);
  const netCents = newPlanChargeCents - currentUnusedCents;

  return {
    creditCents: currentUnusedCents,
    chargeCents: newPlanChargeCents,
    netCents,
    effectiveDate: changeDate,
    rationale: `Credit ${currentUnusedCents} cents for ${currentPlan.name}; charge ${newPlanChargeCents} cents for ${newPlan.name} over ${daysRemaining} day(s).`,
  };
}
