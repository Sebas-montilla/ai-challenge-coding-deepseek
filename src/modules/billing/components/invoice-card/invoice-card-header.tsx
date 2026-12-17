import type { Invoice } from '../../lib/types/invoice.types';
import { InvoiceStatusBadge } from '../invoice-status-badge';

export function InvoiceCardHeader({ invoice }: { invoice: Invoice }) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <p className="font-medium">{invoice.invoiceNumber}</p>
        <p className="text-sm text-slate-500">
          {invoice.periodStart.slice(0, 10)} – {invoice.periodEnd.slice(0, 10)}
        </p>
      </div>
      <InvoiceStatusBadge status={invoice.status} />
    </div>
  );
}
