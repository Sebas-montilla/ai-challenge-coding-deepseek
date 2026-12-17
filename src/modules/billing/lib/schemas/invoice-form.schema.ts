import { z } from 'zod';

export const invoiceLineItemSchema = z.object({
  id: z.string().min(1),
  description: z.string().min(1),
  quantity: z.number().positive(),
  unitPriceCents: z.number().int().nonnegative(),
  amountCents: z.number().int().nonnegative(),
});

export const generateInvoiceSchema = z.object({
  tenantId: z.string().min(1),
  subscriptionId: z.string().min(1).nullable(),
  lineItems: z.array(invoiceLineItemSchema).min(1),
  periodStart: z.string().datetime(),
  periodEnd: z.string().datetime(),
});

export const recordPaymentSchema = z.object({
  tenantId: z.string().min(1),
  invoiceId: z.string().min(1),
  amountCents: z.number().int().positive(),
  method: z.enum(['card', 'bank_transfer', 'ach']),
});

export type GenerateInvoiceInput = z.infer<typeof generateInvoiceSchema>;
export type RecordPaymentInput = z.infer<typeof recordPaymentSchema>;
