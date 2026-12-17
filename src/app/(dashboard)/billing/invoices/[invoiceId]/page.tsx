import { InvoiceDetailScreen } from '@/modules/billing';

export default function InvoiceDetailPage({ params }: { params: { invoiceId: string } }) {
  return <InvoiceDetailScreen invoiceId={params.invoiceId} />;
}
