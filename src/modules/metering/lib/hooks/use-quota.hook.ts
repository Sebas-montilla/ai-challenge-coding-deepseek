'use client';

import { useQuery } from '@tanstack/react-query';
import { QUERY_KEYS } from '@/common/lib/constants';
import type { QuotaStatus } from '../types/quota.types';
import type { Metric } from '../types/usage-event.types';

async function fetchQuotaStatus(tenantId: string, metric: Metric): Promise<QuotaStatus> {
  const params = new URLSearchParams({ tenantId, metric });
  const res = await fetch(`/api/metering/quota?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to fetch quota status');

  return res.json();
}

export function useQuota(tenantId: string, metric: Metric) {
  return useQuery({
    queryKey: QUERY_KEYS.METERING.QUOTA_BY_TENANT(tenantId, metric),
    queryFn: () => fetchQuotaStatus(tenantId, metric),
  });
}
