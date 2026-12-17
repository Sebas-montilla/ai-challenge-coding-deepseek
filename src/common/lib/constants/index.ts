import { BILLING_QUERY_KEYS } from './billing';
import { METERING_QUERY_KEYS } from './metering';

export const QUERY_KEYS = {
  BILLING: BILLING_QUERY_KEYS,
  METERING: METERING_QUERY_KEYS,
} as const;
