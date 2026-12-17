import { NextResponse } from 'next/server';
import { getThrottleState } from '@/modules/metering';

// Thin read endpoint for the grace-period banner. Delegates to the `metering` module.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tenantId = searchParams.get('tenantId');

  if (!tenantId) {
    return NextResponse.json({ error: 'tenantId is required' }, { status: 400 });
  }

  const state = await getThrottleState(tenantId);
  return NextResponse.json(state);
}
