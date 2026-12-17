import type { TenantId } from '@/modules/tenants';

export type PendingChargeStatus = 'pending' | 'invoiced';

export interface PendingOverageCharge {
  id: string;
  tenantId: TenantId;
  metric: string;
  overageUnits: number;
  unitPriceCents: number;
  amountCents: number;
  periodStart: string;
  periodEnd: string;
  status: PendingChargeStatus;
  createdAt: string;
}
