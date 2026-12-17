'use client';

import type { QuotaStatus } from '../lib/types/quota.types';

export function QuotaMeter({ quota }: { quota: QuotaStatus }) {
  const pct = Math.min(quota.utilizationPercent, 100);
  const barColor = quota.isOverLimit
    ? 'bg-red-500'
    : quota.utilizationPercent >= 80
      ? 'bg-amber-500'
      : 'bg-emerald-500';

  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm">
        <span className="font-medium">{quota.metric}</span>
        <span className="text-slate-500">
          {quota.used.toLocaleString()} / {quota.limit.toLocaleString()}
        </span>
      </div>
      <div className="h-2 w-full rounded-full bg-slate-200">
        <div className={`h-2 rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
