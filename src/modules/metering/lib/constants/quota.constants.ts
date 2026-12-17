import type { Metric } from '../types/usage-event.types';
import type { OverageSeverity } from '../types/overage.types';

export const METRICS: readonly Metric[] = ['api_requests', 'storage_bytes', 'compute_seconds'] as const;

export const DEFAULT_QUOTA_LIMITS: Record<Metric, number> = {
  api_requests: 100_000,
  storage_bytes: 5_000_000_000,
  compute_seconds: 10_000,
};

export const OVERAGE_THRESHOLDS: Record<OverageSeverity, number> = {
  warning: 0.8,
  critical: 1.0,
};

export const GRACE_PERIOD_MS = 48 * 60 * 60 * 1000; // 48 hours
export const IDEMPOTENCY_WINDOW_MS = 5 * 60 * 1000; // 5 minutes
export const THROTTLE_METRIC: Metric = 'api_requests';
