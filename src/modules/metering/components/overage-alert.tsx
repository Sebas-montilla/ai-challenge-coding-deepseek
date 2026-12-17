import type { OverageAlert } from '../lib/types/overage.types';

export function OverageAlertItem({ alert }: { alert: OverageAlert }) {
  const tone =
    alert.severity === 'critical'
      ? 'border-red-300 bg-red-50 text-red-800'
      : 'border-amber-300 bg-amber-50 text-amber-800';

  return (
    <div className={`rounded-md border px-3 py-2 text-sm ${tone}`}>
      <span className="font-semibold">{alert.severity.toUpperCase()}:</span> {alert.message}
    </div>
  );
}
