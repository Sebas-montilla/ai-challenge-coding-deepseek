import { listPlans, listInvoicesForTenant } from '../lib/services/invoicing.service';
import { listPendingOverageCharges } from '../lib/services/overage-charge.service';
import { formatCurrency } from '@/common/lib/utils/format-currency.util';
import { InvoiceCard } from '../components/invoice-card/invoice-card';

const TENANT_ID = 'tenant_acme';

export default async function BillingScreen() {
  const [plans, invoices, pendingCharges] = await Promise.all([
    listPlans(),
    listInvoicesForTenant(TENANT_ID),
    listPendingOverageCharges(TENANT_ID),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Billing &amp; Invoices</h1>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {plans.map((plan) => (
          <div key={plan.id} className="rounded-lg border border-slate-200 bg-white p-4">
            <p className="font-semibold">{plan.name}</p>
            <p className="text-sm text-slate-500">{plan.billingCycle} billing</p>
            <p className="mt-1 text-lg font-semibold">{formatCurrency(plan.basePriceCents)}</p>
          </div>
        ))}
      </section>

      {pendingCharges.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-medium">Pending overage charges</h2>
          {pendingCharges.map((charge) => (
            <div
              key={charge.id}
              className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50 px-4 py-3"
            >
              <div>
                <p className="font-medium">{charge.metric}</p>
                <p className="text-sm text-slate-500">
                  {charge.overageUnits.toLocaleString()} units × {formatCurrency(charge.unitPriceCents)}
                </p>
              </div>
              <p className="font-semibold">{formatCurrency(charge.amountCents)}</p>
            </div>
          ))}
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Invoices</h2>
        {invoices.length === 0 ? (
          <p className="text-sm text-slate-500">No invoices yet.</p>
        ) : (
          invoices.map((invoice) => <InvoiceCard key={invoice.id} invoice={invoice} />)
        )}
      </section>
    </div>
  );
}
