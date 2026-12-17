import type { TenantId } from '@/modules/tenants';

export type PaymentStatus = 'pending' | 'succeeded' | 'failed' | 'refunded';

export type PaymentMethod = 'card' | 'bank_transfer' | 'ach';

export interface Payment {
  id: string;
  tenantId: TenantId;
  invoiceId: string;
  amountCents: number;
  currency: string;
  status: PaymentStatus;
  method: PaymentMethod;
  createdAt: string;
}
