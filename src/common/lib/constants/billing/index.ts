export const BILLING_QUERY_KEYS = {
  ALL: ['BILLING'] as const,
  PLANS: ['BILLING', 'PLANS'] as const,
  INVOICES_BY_TENANT: (tenantId: string) => ['BILLING', 'INVOICES', tenantId] as const,
  INVOICE_DETAIL: (invoiceId: string) => ['BILLING', 'INVOICE', invoiceId] as const,
} as const;
