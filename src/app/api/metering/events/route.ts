import { NextResponse } from 'next/server';
import { usageEventSchema, ingestUsageEvent } from '@/modules/metering';
import { billingOverageChargeGateway } from '@/modules/billing';

// High-frequency usage-event ingestion endpoint. Stays thin: it parses the request,
// wires the Billing overage gateway (composition root), and delegates to `metering`.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = usageEventSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const result = await ingestUsageEvent(parsed.data, {
    overageChargeGateway: billingOverageChargeGateway,
  });

  if (result.duplicate) {
    return NextResponse.json({ duplicate: true, message: 'Duplicate event ignored.' }, { status: 200 });
  }

  if (result.throttled) {
    return NextResponse.json(
      { throttled: true, throttle: result.throttle, message: 'Non-critical request throttled.' },
      { status: 429 },
    );
  }

  return NextResponse.json({ accepted: true, ...result }, { status: 202 });
}
