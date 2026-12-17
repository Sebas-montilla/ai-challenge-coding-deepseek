import type { UsageEvent, Metric } from './usage-event.types';
import type { Quota } from './quota.types';
import type { OverageAlert } from './overage.types';
import type { ThrottleState } from './throttle.types';

// Data-access port (interface). Metering use-cases depend on this interface, never
// on a concrete store. The in-memory implementation lives in
// `lib/services/metering.repository.service.ts`.
export interface MeteringRepository {
  recordEvent(event: UsageEvent): Promise<void>;
  /** Atomically claims an eventId within a dedup window. Synchronous by design. */
  claimEventId(eventId: string, occurredAt: string, ttlMs: number): boolean;
  getUsageTotal(tenantId: string, metric: Metric, since: string): Promise<number>;
  getQuota(tenantId: string, metric: Metric): Promise<Quota | null>;
  saveQuota(quota: Quota): Promise<Quota>;
  getThrottleState(tenantId: string): Promise<ThrottleState | null>;
  saveThrottleState(state: ThrottleState): Promise<ThrottleState>;
  listOverageAlerts(tenantId: string): Promise<OverageAlert[]>;
  saveOverageAlert(alert: OverageAlert): Promise<OverageAlert>;
}
