import type { TenantId } from '@/modules/tenants';

export type Metric = 'api_requests' | 'storage_bytes' | 'compute_seconds';

export interface UsageEvent {
  id: string;
  eventId: string;
  tenantId: TenantId;
  metric: Metric;
  value: number;
  critical: boolean;
  occurredAt: string;
}
