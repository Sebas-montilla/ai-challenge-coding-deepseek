// Public API of the `billing` module.
//
// Other modules may only import from this barrel — never from a deep path such as
// `@/modules/billing/lib/services/...`. The `billing` module depends on the `tenants`
// public barrel (for the `TenantId` type), on `src/common` (shared infra), and — for the
// overage gateway only — on Metering's *port* type (`OverageChargeGateway`). It never
// reaches into Metering's internals.

export * from './lib/types/plan.types';
export * from './lib/types/invoice.types';
export * from './lib/types/payment.types';
export * from './lib/types/proration.types';
export * from './lib/types/pending-charge.types';
export * from './lib/schemas/invoice-form.schema';
export {
  listPlans,
  getSubscriptionForTenant,
  listInvoicesForTenant,
  getInvoice,
  generateInvoice,
  recordPayment,
  markInvoiceStatus,
} from './lib/services/invoicing.service';
export { prorateAmount, computeProration } from './lib/services/proration.service';
export {
  createPendingOverageCharge,
  listPendingOverageCharges,
  billingOverageChargeGateway,
} from './lib/services/overage-charge.service';
export { default as BillingScreen } from './screens/billing-screen';
export { default as InvoiceDetailScreen } from './screens/invoice-detail-screen';
