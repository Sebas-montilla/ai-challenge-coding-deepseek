import Link from 'next/link';
import type { Invoice } from '../../lib/types/invoice.types';

export function InvoiceCardActions({ invoice }: { invoice: Invoice }) {
  return (
    <div className="mt-3 flex gap-2">
      <Link href={`/billing/invoices/${invoice.id}`} className="text-sm font-medium text-blue-600 hover:underline">
        View details
      </Link>
    </div>
  );
}
