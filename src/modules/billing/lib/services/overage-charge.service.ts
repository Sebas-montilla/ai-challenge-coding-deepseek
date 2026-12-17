import type { OverageChargeGateway, OverageOccurrence } from '@/modules/metering';
import type { BillingRepository } from '../types/billing.repository.types';
import type { PendingOverageCharge } from '../types/pending-charge.types';
import { OVERAGE_UNIT_PRICES_CENTS } from '../constants/invoice.constants';
import { billingRepository } from './billing.repository.service';

// Idempotently creates a single pending overage line item per tenant/metric/period.
export async function createPendingOverageCharge(
  occurrence: OverageOccurrence,
  repo: BillingRepository = billingRepository,
): Promise<PendingOverageCharge | null> {
  const existing = await repo.getPendingOverageCharge(
    occurrence.tenantId,
    occurrence.metric,
    occurrence.periodStart,
  );
  if (existing) return existing;

  const unitPriceCents = OVERAGE_UNIT_PRICES_CENTS[occurrence.metric] ?? 1;
  const amountCents = Math.ceil(occurrence.overageUnits * unitPriceCents);

  const charge: PendingOverageCharge = {
    id: crypto.randomUUID(),
    tenantId: occurrence.tenantId,
    metric: occurrence.metric,
    overageUnits: occurrence.overageUnits,
    unitPriceCents,
    amountCents,
    periodStart: occurrence.periodStart,
    periodEnd: occurrence.periodEnd,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  return repo.savePendingOverageCharge(charge);
}

export async function listPendingOverageCharges(
  tenantId: string,
  repo: BillingRepository = billingRepository,
): Promise<PendingOverageCharge[]> {
  return repo.listPendingOverageCharges(tenantId);
}

// Adapter that implements Metering's outbound port. This is the only place Billing
// couples to Metering — and only to its port *type*. Metering never imports Billing.
export const billingOverageChargeGateway: OverageChargeGateway = {
  async createPendingOverageCharge(occurrence: OverageOccurrence): Promise<void> {
    await createPendingOverageCharge(occurrence);
  },
};
