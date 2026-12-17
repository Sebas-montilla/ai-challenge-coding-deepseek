import type { TenantId } from '@/modules/tenants';
import type { Metric } from './usage-event.types';

export interface Quota {
  /** Composite key: `${tenantId}:${metric}`. */
  id: string;
  tenantId: TenantId;
  metric: Metric;
  limit: number;
  used: number;
  periodStart: string;
  periodEnd: string;
}

export interface QuotaStatus {
  tenantId: TenantId;
  metric: Metric;
  limit: number;
  used: number;
  remaining: number;
  utilizationPercent: number;
  isOverLimit: boolean;
}
