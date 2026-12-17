'use server';

import { revalidatePath } from 'next/cache';
import { generateInvoiceSchema } from '../schemas/invoice-form.schema';
import { generateInvoice } from '../services/invoicing.service';

export async function generateInvoiceAction(formData: FormData) {
  const parsed = generateInvoiceSchema.safeParse({
    tenantId: formData.get('tenantId'),
    subscriptionId: formData.get('subscriptionId') || null,
    periodStart: formData.get('periodStart'),
    periodEnd: formData.get('periodEnd'),
    lineItems: JSON.parse(String(formData.get('lineItems') ?? '[]')),
  });

  if (!parsed.success) {
    return { error: parsed.error.flatten() };
  }

  const invoice = await generateInvoice(parsed.data);
  revalidatePath('/billing');

  return { invoice };
}
