import type { BillingRepository } from '../types/billing.repository.types';
import type { Invoice, InvoiceStatus } from '../types/invoice.types';
import type { Payment } from '../types/payment.types';
import type { Plan, Subscription } from '../types/plan.types';
import { DEFAULT_CURRENCY, TAX_RATE, PAYMENT_TERMS_DAYS } from '../constants/invoice.constants';
import {
  generateInvoiceSchema,
  recordPaymentSchema,
  type GenerateInvoiceInput,
  type RecordPaymentInput,
} from '../schemas/invoice-form.schema';
import { billingRepository } from './billing.repository.service';

let invoiceSequence = 1000;

export async function listPlans(repo: BillingRepository = billingRepository): Promise<Plan[]> {
  return repo.listPlans();
}

export async function getSubscriptionForTenant(
  tenantId: string,
  repo: BillingRepository = billingRepository,
): Promise<Subscription | null> {
  return repo.getSubscriptionForTenant(tenantId);
}

export async function listInvoicesForTenant(
  tenantId: string,
  repo: BillingRepository = billingRepository,
): Promise<Invoice[]> {
  return repo.listInvoicesForTenant(tenantId);
}

export async function getInvoice(
  id: string,
  repo: BillingRepository = billingRepository,
): Promise<Invoice | null> {
  return repo.getInvoice(id);
}

export async function generateInvoice(
  raw: GenerateInvoiceInput,
  repo: BillingRepository = billingRepository,
): Promise<Invoice> {
  const input = generateInvoiceSchema.parse(raw);

  const subtotalCents = input.lineItems.reduce((sum, item) => sum + item.amountCents, 0);
  const taxCents = Math.round(subtotalCents * TAX_RATE);
  const totalCents = subtotalCents + taxCents;
  const issuedAt = new Date().toISOString();

  const invoice: Invoice = {
    id: crypto.randomUUID(),
    tenantId: input.tenantId,
    subscriptionId: input.subscriptionId,
    invoiceNumber: `INV-${invoiceSequence++}`,
    status: 'draft',
    currency: DEFAULT_CURRENCY,
    subtotalCents,
    taxCents,
    totalCents,
    periodStart: input.periodStart,
    periodEnd: input.periodEnd,
    issuedAt,
    dueAt: addDays(issuedAt, PAYMENT_TERMS_DAYS),
    paidAt: null,
    lineItems: input.lineItems,
  };

  return repo.saveInvoice(invoice);
}

export async function recordPayment(
  raw: RecordPaymentInput,
  repo: BillingRepository = billingRepository,
): Promise<{ payment: Payment; invoice: Invoice | null }> {
  const input = recordPaymentSchema.parse(raw);

  const payment: Payment = {
    id: crypto.randomUUID(),
    tenantId: input.tenantId,
    invoiceId: input.invoiceId,
    amountCents: input.amountCents,
    currency: DEFAULT_CURRENCY,
    status: 'succeeded',
    method: input.method,
    createdAt: new Date().toISOString(),
  };

  const savedPayment = await repo.savePayment(payment);
  const invoice = await repo.getInvoice(input.invoiceId);

  let updatedInvoice: Invoice | null = null;
  if (invoice && invoice.totalCents <= input.amountCents) {
    updatedInvoice = await markInvoiceStatus(input.invoiceId, 'paid', repo);
  }

  return { payment: savedPayment, invoice: updatedInvoice };
}

export async function markInvoiceStatus(
  id: string,
  status: InvoiceStatus,
  repo: BillingRepository = billingRepository,
): Promise<Invoice | null> {
  const invoice = await repo.getInvoice(id);
  if (!invoice) return null;

  return repo.saveInvoice({
    ...invoice,
    status,
    paidAt: status === 'paid' ? new Date().toISOString() : invoice.paidAt,
  });
}

function addDays(iso: string, days: number): string {
  const date = new Date(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString();
}
