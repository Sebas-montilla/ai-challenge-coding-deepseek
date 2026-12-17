import { NextResponse } from 'next/server';
import { getQuotaStatus, METRICS, type Metric } from '@/modules/metering';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tenantId = searchParams.get('tenantId');
  const metric = searchParams.get('metric');

  if (!tenantId || !metric || !(METRICS as readonly string[]).includes(metric)) {
    return NextResponse.json({ error: 'tenantId and a valid metric are required' }, { status: 400 });
  }

  const status = await getQuotaStatus(tenantId, metric as Metric);
  return NextResponse.json(status);
}
