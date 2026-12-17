'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

// Local shape of the grace status returned by `/api/metering/throttle`. The banner only
// depends on this API contract — not on the `metering` module's internals.
interface GraceBannerStatus {
  status: 'active' | 'grace' | 'throttled';
  graceEndsAt: string | null;
  isThrottled: boolean;
}

const TICK_MS = 1000;

export function OverageGraceBanner({ tenantId }: { tenantId: string }) {
  const [status, setStatus] = useState<GraceBannerStatus | null>(null);
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    let active = true;

    fetch(`/api/metering/throttle?tenantId=${encodeURIComponent(tenantId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: GraceBannerStatus | null) => {
        if (active) setStatus(data);
      })
      .catch(() => {
        // Banner is best-effort; ignore fetch failures.
      });

    return () => {
      active = false;
    };
  }, [tenantId]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(id);
  }, []);

  if (!status || status.status === 'active') return null;

  const graceEndsAt = status.graceEndsAt ? Date.parse(status.graceEndsAt) : null;
  const throttled = status.isThrottled || (graceEndsAt !== null && now >= graceEndsAt);
  const remainingMs = graceEndsAt !== null ? Math.max(graceEndsAt - now, 0) : 0;

  return (
    <div className="border-t border-amber-300 bg-amber-50">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-3">
        <p className="text-sm text-amber-800">
          {throttled ? (
            <>Usage limit exceeded — non-critical requests are now throttled.</>
          ) : (
            <>
              Usage limit exceeded — grace period ends in{' '}
              <span className="font-semibold tabular-nums">{formatRemaining(remainingMs)}</span>.
            </>
          )}
        </p>
        <Link
          href="/billing"
          className="rounded-md bg-amber-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-amber-700"
        >
          Upgrade plan
        </Link>
      </div>
    </div>
  );
}

function formatRemaining(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${hours}h ${minutes}m ${seconds}s`;
}
