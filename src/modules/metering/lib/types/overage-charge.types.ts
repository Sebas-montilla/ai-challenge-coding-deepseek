import type { TenantId } from '@/modules/tenants';

export interface OverageOccurrence {
  tenantId: TenantId;
  metric: string;
  limit: number;
  used: number;
  overageUnits: number;
  periodStart: string;
  periodEnd: string;
  occurredAt: string;
}

// Outbound port — the Usage Metering domain depends on this abstraction to request a
// pending overage charge. It never imports from, or mutates, the Billing domain.
export interface OverageChargeGateway {
  createPendingOverageCharge(occurrence: OverageOccurrence): Promise<void>;
}
