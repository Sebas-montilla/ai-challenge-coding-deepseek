import type { TenantId } from '@/modules/tenants';
import type { Plan, Subscription } from './plan.types';
import type { Invoice } from './invoice.types';
import type { Payment } from './payment.types';
import type { PendingOverageCharge } from './pending-charge.types';

// Data-access port (interface). Business-logic services depend on this interface,
// never on a concrete store. The in-memory implementation lives in
// `lib/services/billing.repository.service.ts`.
export interface BillingRepository {
  listPlans(): Promise<Plan[]>;
  getPlan(id: string): Promise<Plan | null>;
  getSubscriptionForTenant(tenantId: TenantId): Promise<Subscription | null>;
  listInvoicesForTenant(tenantId: TenantId): Promise<Invoice[]>;
  getInvoice(id: string): Promise<Invoice | null>;
  saveInvoice(invoice: Invoice): Promise<Invoice>;
  savePayment(payment: Payment): Promise<Payment>;
  getPendingOverageCharge(tenantId: TenantId, metric: string, periodStart: string): Promise<PendingOverageCharge | null>;
  savePendingOverageCharge(charge: PendingOverageCharge): Promise<PendingOverageCharge>;
  listPendingOverageCharges(tenantId: TenantId): Promise<PendingOverageCharge[]>;
}
