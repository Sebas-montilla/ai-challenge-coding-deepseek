import type { TenantId } from '@/modules/tenants';

export type BillingCycle = 'monthly' | 'yearly';

export interface PlanQuotaLimits {
  eventsPerMonth: number;
  storageBytes: number;
}

export interface Plan {
  id: string;
  name: string;
  code: string;
  basePriceCents: number;
  billingCycle: BillingCycle;
  quotaLimits: PlanQuotaLimits;
  isActive: boolean;
}

export type SubscriptionStatus = 'active' | 'trialing' | 'canceled' | 'past_due';

export interface Subscription {
  id: string;
  tenantId: TenantId;
  planId: string;
  status: SubscriptionStatus;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
}
