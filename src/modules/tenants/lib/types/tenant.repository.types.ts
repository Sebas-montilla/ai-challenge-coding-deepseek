import type { Tenant, TenantId, TenantMember, ApiKey } from './tenant.types';

export interface TenantRepository {
  getTenant(id: TenantId): Promise<Tenant | null>;
  listMembers(tenantId: TenantId): Promise<TenantMember[]>;
  listApiKeys(tenantId: TenantId): Promise<ApiKey[]>;
}
