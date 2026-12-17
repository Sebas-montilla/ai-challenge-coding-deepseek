import { InvoiceDetailScreen } from '@/modules/billing';

export default async function InvoiceDetailPage({ params }: { params: Promise<{ invoiceId: string }> }) {
  const { invoiceId } = await params;
  return <InvoiceDetailScreen invoiceId={invoiceId} />;
}
