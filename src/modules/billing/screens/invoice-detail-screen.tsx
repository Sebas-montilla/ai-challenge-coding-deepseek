import { notFound } from 'next/navigation';
import { getInvoice } from '../lib/services/invoicing.service';
import { formatCurrency } from '@/common/lib/utils/format-currency.util';
import { InvoiceStatusBadge } from '../components/invoice-status-badge';

export default async function InvoiceDetailScreen({ invoiceId }: { invoiceId: string }) {
  const invoice = await getInvoice(invoiceId);
  if (!invoice) notFound();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{invoice.invoiceNumber}</h1>
        <InvoiceStatusBadge status={invoice.status} />
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left">
              <th className="py-2">Description</th>
              <th className="py-2 text-right">Qty</th>
              <th className="py-2 text-right">Unit</th>
              <th className="py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {invoice.lineItems.map((item) => (
              <tr key={item.id} className="border-b border-slate-100">
                <td className="py-2">{item.description}</td>
                <td className="py-2 text-right">{item.quantity}</td>
                <td className="py-2 text-right">{formatCurrency(item.unitPriceCents, invoice.currency)}</td>
                <td className="py-2 text-right">{formatCurrency(item.amountCents, invoice.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-4 space-y-1 text-right text-sm">
          <p>Subtotal: {formatCurrency(invoice.subtotalCents, invoice.currency)}</p>
          <p>Tax: {formatCurrency(invoice.taxCents, invoice.currency)}</p>
          <p className="text-lg font-semibold">Total: {formatCurrency(invoice.totalCents, invoice.currency)}</p>
        </div>
      </div>
    </div>
  );
}
