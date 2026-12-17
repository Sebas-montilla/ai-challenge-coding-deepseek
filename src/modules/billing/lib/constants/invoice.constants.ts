import type { InvoiceStatus } from '../types/invoice.types';

export const DEFAULT_CURRENCY = 'USD';
export const TAX_RATE = 0.08; // 8% sales tax
export const PAYMENT_TERMS_DAYS = 30;

export const INVOICE_STATUSES: readonly InvoiceStatus[] = [
  'draft',
  'open',
  'paid',
  'void',
  'overdue',
] as const;

// Per-unit overage price (in cents) applied when converting an overage occurrence into
// a pending line item. Owned by Billing — Metering never supplies or knows pricing.
export const OVERAGE_UNIT_PRICES_CENTS: Record<string, number> = {
  api_requests: 1, // 1¢ per overage request
  compute_seconds: 1, // 1¢ per overage second
  storage_bytes: 0, // storage is not throttle-billed
};
