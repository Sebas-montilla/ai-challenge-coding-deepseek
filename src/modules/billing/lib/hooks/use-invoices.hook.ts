'use client';

import { useQuery } from '@tanstack/react-query';
import { QUERY_KEYS } from '@/common/lib/constants';
import type { Invoice } from '../types/invoice.types';

async function fetchInvoices(tenantId: string): Promise<Invoice[]> {
  const res = await fetch(`/api/billing/invoices?tenantId=${encodeURIComponent(tenantId)}`);
  if (!res.ok) throw new Error('Failed to fetch invoices');

  return res.json();
}

export function useInvoices(tenantId: string) {
  return useQuery({
    queryKey: QUERY_KEYS.BILLING.INVOICES_BY_TENANT(tenantId),
    queryFn: () => fetchInvoices(tenantId),
  });
}
