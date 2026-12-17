import type { TenantId } from '@/modules/tenants';
import type { Metric } from './usage-event.types';

export type OverageSeverity = 'warning' | 'critical';

export interface OverageAlert {
  id: string;
  tenantId: TenantId;
  metric: Metric;
  severity: OverageSeverity;
  limit: number;
  used: number;
  thresholdPercent: number;
  message: string;
  createdAt: string;
}
