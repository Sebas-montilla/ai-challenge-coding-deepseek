import type { MeteringRepository } from '../types/metering.repository.types';
import type { UsageEvent, Metric } from '../types/usage-event.types';
import type { Quota, QuotaStatus } from '../types/quota.types';
import type { OverageAlert, OverageSeverity } from '../types/overage.types';
import type { ThrottleState } from '../types/throttle.types';
import type { OverageChargeGateway, OverageOccurrence } from '../types/overage-charge.types';
import {
  OVERAGE_THRESHOLDS,
  DEFAULT_QUOTA_LIMITS,
  GRACE_PERIOD_MS,
  IDEMPOTENCY_WINDOW_MS,
  THROTTLE_METRIC,
} from '../constants/quota.constants';
import { usageEventSchema, type UsageEventInput } from '../schemas/usage-event.schema';
import { meteringRepository } from './metering.repository.service';

export interface IngestOptions {
  repo?: MeteringRepository;
  overageChargeGateway?: OverageChargeGateway | null;
}

export interface IngestResult {
  duplicate: boolean;
  throttled: boolean;
  event: UsageEvent | null;
  quota: Quota | null;
  alert: OverageAlert | null;
  throttle: ThrottleState | null;
}

export async function ingestUsageEvent(
  raw: UsageEventInput,
  options: IngestOptions = {},
): Promise<IngestResult> {
  const repo = options.repo ?? meteringRepository;
  const gateway = options.overageChargeGateway ?? null;
  const input = usageEventSchema.parse(raw);
  const now = new Date().toISOString();

  // Idempotency: atomically claim the eventId so duplicate events within the dedup
  // window are ignored (no double billing, no premature throttle).
  if (!repo.claimEventId(input.eventId, now, IDEMPOTENCY_WINDOW_MS)) {
    return { duplicate: true, throttled: false, event: null, quota: null, alert: null, throttle: null };
  }

  // Hard-throttle non-critical requests once the grace period has elapsed.
  const currentThrottle = await repo.getThrottleState(input.tenantId);
  if (isThrottledNow(currentThrottle, now) && !input.critical) {
    return { duplicate: false, throttled: true, event: null, quota: null, alert: null, throttle: currentThrottle };
  }

  const event: UsageEvent = {
    id: crypto.randomUUID(),
    eventId: input.eventId,
    tenantId: input.tenantId,
    metric: input.metric,
    value: input.value,
    critical: input.critical,
    occurredAt: input.occurredAt ?? now,
  };

  await repo.recordEvent(event);

  const quota = await applyUsage(repo, input.tenantId, input.metric, input.value);
  const alert = await evaluateOverage(repo, quota);
  const throttle = await evaluateThrottle(repo, gateway, quota, now);

  return { duplicate: false, throttled: false, event, quota, alert, throttle };
}

export async function getQuotaStatus(
  tenantId: string,
  metric: Metric,
  limit?: number,
  repo: MeteringRepository = meteringRepository,
): Promise<QuotaStatus> {
  const quota = await repo.getQuota(tenantId, metric);
  const resolvedLimit = limit ?? quota?.limit ?? DEFAULT_QUOTA_LIMITS[metric];
  const used = quota?.used ?? 0;

  return buildQuotaStatus(tenantId, metric, resolvedLimit, used);
}

export async function getThrottleState(
  tenantId: string,
  repo: MeteringRepository = meteringRepository,
): Promise<ThrottleState | null> {
  return repo.getThrottleState(tenantId);
}

export async function listOverageAlerts(
  tenantId: string,
  repo: MeteringRepository = meteringRepository,
): Promise<OverageAlert[]> {
  return repo.listOverageAlerts(tenantId);
}

async function applyUsage(
  repo: MeteringRepository,
  tenantId: string,
  metric: Metric,
  value: number,
): Promise<Quota> {
  const existing = await repo.getQuota(tenantId, metric);
  const now = new Date().toISOString();

  const next: Quota = existing ?? {
    id: `${tenantId}:${metric}`,
    tenantId,
    metric,
    limit: DEFAULT_QUOTA_LIMITS[metric],
    used: 0,
    periodStart: now,
    periodEnd: now, // In production this would be the tenant's billing-period boundary.
  };

  return repo.saveQuota({ ...next, used: next.used + value });
}

async function evaluateOverage(repo: MeteringRepository, quota: Quota): Promise<OverageAlert | null> {
  const utilization = quota.limit > 0 ? quota.used / quota.limit : 0;

  let severity: OverageSeverity | null = null;
  if (utilization >= OVERAGE_THRESHOLDS.critical) severity = 'critical';
  else if (utilization >= OVERAGE_THRESHOLDS.warning) severity = 'warning';

  if (!severity) return null;

  const alert: OverageAlert = {
    id: crypto.randomUUID(),
    tenantId: quota.tenantId,
    metric: quota.metric,
    severity,
    limit: quota.limit,
    used: quota.used,
    thresholdPercent: OVERAGE_THRESHOLDS[severity],
    message: `${quota.metric} usage for tenant ${quota.tenantId} is at ${Math.round(utilization * 100)}% of limit.`,
    createdAt: new Date().toISOString(),
  };

  return repo.saveOverageAlert(alert);
}

async function evaluateThrottle(
  repo: MeteringRepository,
  gateway: OverageChargeGateway | null,
  quota: Quota,
  now: string,
): Promise<ThrottleState | null> {
  if (quota.metric !== THROTTLE_METRIC) return null;

  const existing = await repo.getThrottleState(quota.tenantId);
  const isOverLimit = quota.used > quota.limit;

  if (!isOverLimit) {
    if (existing && existing.status !== 'active') {
      return repo.saveThrottleState(createActiveThrottleState(quota.tenantId));
    }
    return existing;
  }

  if (!existing) {
    const state = createGraceThrottleState(quota.tenantId, now);
    await repo.saveThrottleState(state);

    // Signal Billing exactly once, at the moment the tenant crosses 100%.
    await gateway?.createPendingOverageCharge(toOccurrence(quota, now));

    return state;
  }

  if (existing.status === 'grace' && existing.graceEndsAt && now >= existing.graceEndsAt) {
    return repo.saveThrottleState({ ...existing, status: 'throttled', isThrottled: true });
  }

  return existing;
}

function isThrottledNow(state: ThrottleState | null, now: string): boolean {
  if (!state) return false;
  if (state.status === 'throttled') return true;
  return state.status === 'grace' && state.graceEndsAt !== null && now >= state.graceEndsAt;
}

function createGraceThrottleState(tenantId: string, startedAt: string): ThrottleState {
  const graceEndsAt = new Date(Date.parse(startedAt) + GRACE_PERIOD_MS).toISOString();

  return {
    tenantId,
    status: 'grace',
    graceStartedAt: startedAt,
    graceEndsAt,
    overageStartedAt: startedAt,
    isThrottled: false,
  };
}

function createActiveThrottleState(tenantId: string): ThrottleState {
  return {
    tenantId,
    status: 'active',
    graceStartedAt: null,
    graceEndsAt: null,
    overageStartedAt: null,
    isThrottled: false,
  };
}

function toOccurrence(quota: Quota, occurredAt: string): OverageOccurrence {
  return {
    tenantId: quota.tenantId,
    metric: quota.metric,
    limit: quota.limit,
    used: quota.used,
    overageUnits: Math.max(quota.used - quota.limit, 0),
    periodStart: quota.periodStart,
    periodEnd: quota.periodEnd,
    occurredAt,
  };
}

function buildQuotaStatus(tenantId: string, metric: Metric, limit: number, used: number): QuotaStatus {
  const utilizationPercent = limit > 0 ? Math.round((used / limit) * 100) : 0;

  return {
    tenantId,
    metric,
    limit,
    used,
    remaining: Math.max(limit - used, 0),
    utilizationPercent,
    isOverLimit: used > limit,
  };
}
