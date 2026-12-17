'use server';

import { revalidatePath } from 'next/cache';
import { recordPaymentSchema } from '../schemas/invoice-form.schema';
import { recordPayment } from '../services/invoicing.service';

export async function recordPaymentAction(formData: FormData) {
  const parsed = recordPaymentSchema.safeParse({
    tenantId: formData.get('tenantId'),
    invoiceId: formData.get('invoiceId'),
    amountCents: Number(formData.get('amountCents')),
    method: formData.get('method'),
  });

  if (!parsed.success) {
    return { error: parsed.error.flatten() };
  }

  const result = await recordPayment(parsed.data);
  revalidatePath('/billing');
  revalidatePath(`/billing/invoices/${result.payment.invoiceId}`);

  return result;
}
