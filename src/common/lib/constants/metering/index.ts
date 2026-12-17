export const METERING_QUERY_KEYS = {
  ALL: ['METERING'] as const,
  QUOTA_BY_TENANT: (tenantId: string, metric: string) => ['METERING', 'QUOTA', tenantId, metric] as const,
  OVERAGES_BY_TENANT: (tenantId: string) => ['METERING', 'OVERAGES', tenantId] as const,
} as const;
