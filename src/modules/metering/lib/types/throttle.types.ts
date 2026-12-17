import type { TenantId } from '@/modules/tenants';

export type ThrottleStatus = 'active' | 'grace' | 'throttled';

export interface ThrottleState {
  tenantId: TenantId;
  status: ThrottleStatus;
  graceStartedAt: string | null;
  graceEndsAt: string | null;
  overageStartedAt: string | null;
  /** True once the grace window has elapsed and hard throttling is active. */
  isThrottled: boolean;
}
