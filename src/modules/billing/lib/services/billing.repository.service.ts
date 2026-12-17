import { createMemoryCollection } from '@/common/lib/db';
import type { BillingRepository } from '../types/billing.repository.types';
import type { Plan, Subscription } from '../types/plan.types';
import type { Invoice } from '../types/invoice.types';
import type { Payment } from '../types/payment.types';
import type { PendingOverageCharge } from '../types/pending-charge.types';

const plans = createMemoryCollection<Plan>([
  {
    id: 'plan_starter',
    name: 'Starter',
    code: 'starter',
    basePriceCents: 2900,
    billingCycle: 'monthly',
    quotaLimits: { eventsPerMonth: 100_000, storageBytes: 5_000_000_000 },
    isActive: true,
  },
  {
    id: 'plan_pro',
    name: 'Pro',
    code: 'pro',
    basePriceCents: 9900,
    billingCycle: 'monthly',
    quotaLimits: { eventsPerMonth: 1_000_000, storageBytes: 50_000_000_000 },
    isActive: true,
  },
]);

const subscriptions = createMemoryCollection<Subscription>([
  {
    id: 'sub_acme',
    tenantId: 'tenant_acme',
    planId: 'plan_starter',
    status: 'active',
    currentPeriodStart: '2026-12-01T00:00:00Z',
    currentPeriodEnd: '2026-12-31T23:59:59Z',
    cancelAtPeriodEnd: false,
  },
]);

const invoices = createMemoryCollection<Invoice>([]);
const payments = createMemoryCollection<Payment>([]);
const pendingCharges = createMemoryCollection<PendingOverageCharge>([]);

export class InMemoryBillingRepository implements BillingRepository {
  async listPlans(): Promise<Plan[]> {
    return plans.all();
  }

  async getPlan(id: string): Promise<Plan | null> {
    return plans.get(id) ?? null;
  }

  async getSubscriptionForTenant(tenantId: string): Promise<Subscription | null> {
    return subscriptions.all().find((subscription) => subscription.tenantId === tenantId) ?? null;
  }

  async listInvoicesForTenant(tenantId: string): Promise<Invoice[]> {
    return invoices.all().filter((invoice) => invoice.tenantId === tenantId);
  }

  async getInvoice(id: string): Promise<Invoice | null> {
    return invoices.get(id) ?? null;
  }

  async saveInvoice(invoice: Invoice): Promise<Invoice> {
    return invoices.insert(invoice);
  }

  async savePayment(payment: Payment): Promise<Payment> {
    return payments.insert(payment);
  }

  async getPendingOverageCharge(
    tenantId: string,
    metric: string,
    periodStart: string,
  ): Promise<PendingOverageCharge | null> {
    return (
      pendingCharges
        .all()
        .find(
          (charge) =>
            charge.tenantId === tenantId && charge.metric === metric && charge.periodStart === periodStart,
        ) ?? null
    );
  }

  async savePendingOverageCharge(charge: PendingOverageCharge): Promise<PendingOverageCharge> {
    return pendingCharges.insert(charge);
  }

  async listPendingOverageCharges(tenantId: string): Promise<PendingOverageCharge[]> {
    return pendingCharges.all().filter((charge) => charge.tenantId === tenantId);
  }
}

export const billingRepository = new InMemoryBillingRepository();
