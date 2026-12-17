import { METRICS } from '../lib/constants/quota.constants';
import { getQuotaStatus, listOverageAlerts } from '../lib/services/metering.service';
import { QuotaMeter } from '../components/quota-meter';
import { OverageAlertItem } from '../components/overage-alert';

const TENANT_ID = 'tenant_acme';

export default async function MeteringScreen() {
  const [quotaStatuses, alerts] = await Promise.all([
    Promise.all(METRICS.map((metric) => getQuotaStatus(TENANT_ID, metric))),
    listOverageAlerts(TENANT_ID),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Usage Metering</h1>

      <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-4">
        {quotaStatuses.map((quota) => (
          <QuotaMeter key={quota.metric} quota={quota} />
        ))}
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-medium">Overage Alerts</h2>
        {alerts.length === 0 ? (
          <p className="text-sm text-slate-500">No overage alerts.</p>
        ) : (
          alerts.map((alert) => <OverageAlertItem key={alert.id} alert={alert} />)
        )}
      </section>
    </div>
  );
}
