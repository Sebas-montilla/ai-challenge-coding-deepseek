import { createMemoryCollection } from '@/common/lib/db';
import type { MeteringRepository } from '../types/metering.repository.types';
import type { UsageEvent, Metric } from '../types/usage-event.types';
import type { Quota } from '../types/quota.types';
import type { OverageAlert } from '../types/overage.types';
import type { ThrottleState } from '../types/throttle.types';

const events = createMemoryCollection<UsageEvent>([]);
const quotas = createMemoryCollection<Quota>([]);
const alerts = createMemoryCollection<OverageAlert>([]);

export class InMemoryMeteringRepository implements MeteringRepository {
  private readonly seenEventIds = new Map<string, number>();
  private readonly throttleStates = new Map<string, ThrottleState>();

  async recordEvent(event: UsageEvent): Promise<void> {
    events.insert(event);
  }

  // Synchronous and atomic by design: the check-and-set completes within a single tick,
  // so two concurrent duplicate events can never both claim the same eventId.
  claimEventId(eventId: string, occurredAt: string, ttlMs: number): boolean {
    const now = Date.parse(occurredAt);

    for (const [id, seenAt] of this.seenEventIds) {
      if (now - seenAt > ttlMs) this.seenEventIds.delete(id);
    }

    if (this.seenEventIds.has(eventId)) return false;

    this.seenEventIds.set(eventId, now);
    return true;
  }

  async getUsageTotal(tenantId: string, metric: Metric, since: string): Promise<number> {
    return events
      .all()
      .filter((event) => event.tenantId === tenantId && event.metric === metric && event.occurredAt >= since)
      .reduce((sum, event) => sum + event.value, 0);
  }

  async getQuota(tenantId: string, metric: Metric): Promise<Quota | null> {
    return quotas.get(`${tenantId}:${metric}`) ?? null;
  }

  async saveQuota(quota: Quota): Promise<Quota> {
    return quotas.insert(quota);
  }

  async getThrottleState(tenantId: string): Promise<ThrottleState | null> {
    return this.throttleStates.get(tenantId) ?? null;
  }

  async saveThrottleState(state: ThrottleState): Promise<ThrottleState> {
    this.throttleStates.set(state.tenantId, state);
    return state;
  }

  async listOverageAlerts(tenantId: string): Promise<OverageAlert[]> {
    return alerts.all().filter((alert) => alert.tenantId === tenantId);
  }

  async saveOverageAlert(alert: OverageAlert): Promise<OverageAlert> {
    return alerts.insert(alert);
  }
}

export const meteringRepository = new InMemoryMeteringRepository();
