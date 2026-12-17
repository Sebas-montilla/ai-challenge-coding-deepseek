import { z } from 'zod';

export const usageEventSchema = z.object({
  eventId: z.string().min(1),
  tenantId: z.string().min(1),
  metric: z.enum(['api_requests', 'storage_bytes', 'compute_seconds']),
  value: z.number().positive(),
  critical: z.boolean().default(false),
  occurredAt: z.string().datetime().optional(),
});

export type UsageEventInput = z.infer<typeof usageEventSchema>;
