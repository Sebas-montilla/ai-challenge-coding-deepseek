import type { Invoice } from '../../lib/types/invoice.types';
import { formatCurrency } from '@/common/lib/utils/format-currency.util';
import { InvoiceCardHeader } from './invoice-card-header';
import { InvoiceCardActions } from './invoice-card-actions';

export function InvoiceCard({ invoice }: { invoice: Invoice }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <InvoiceCardHeader invoice={invoice} />
      <p className="mt-2 text-2xl font-semibold">{formatCurrency(invoice.totalCents, invoice.currency)}</p>
      <InvoiceCardActions invoice={invoice} />
    </div>
  );
}
