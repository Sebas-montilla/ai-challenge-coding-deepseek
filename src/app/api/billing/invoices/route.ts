import { NextResponse } from 'next/server';
import { listInvoicesForTenant } from '@/modules/billing';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tenantId = searchParams.get('tenantId');

  if (!tenantId) {
    return NextResponse.json({ error: 'tenantId is required' }, { status: 400 });
  }

  const invoices = await listInvoicesForTenant(tenantId);
  return NextResponse.json(invoices);
}
