// Public API of the `metering` module.
//
// Other modules may only import from this barrel — never from a deep path such as
// `@/modules/metering/lib/services/...`. The `metering` module depends on the `tenants`
// public barrel (for the `TenantId` type) and on `src/common` (shared infra). It never
// imports from `billing` — it exposes an `OverageChargeGateway` port that Billing
// implements and that the app layer (composition root) injects at call time.

export * from './lib/types/usage-event.types';
export * from './lib/types/quota.types';
export * from './lib/types/overage.types';
export * from './lib/types/throttle.types';
export * from './lib/types/overage-charge.types';
export * from './lib/schemas/usage-event.schema';
export { METRICS } from './lib/constants/quota.constants';
export {
  ingestUsageEvent,
  getQuotaStatus,
  getThrottleState,
  listOverageAlerts,
} from './lib/services/metering.service';
export { default as MeteringScreen } from './screens/metering-screen';
