import { createMemoryCollection } from '@/common/lib/db';
import type { TenantRepository } from '../types/tenant.repository.types';
import type { Tenant, TenantId, TenantMember, ApiKey } from '../types/tenant.types';

const tenants = createMemoryCollection<Tenant>([
  { id: 'tenant_acme', name: 'Acme Corp', slug: 'acme', createdAt: '2024-01-01T00:00:00Z' },
]);

const members = createMemoryCollection<TenantMember>([
  { id: 'member_1', tenantId: 'tenant_acme', userId: 'user_1', role: 'owner', joinedAt: '2024-01-01T00:00:00Z' },
  { id: 'member_2', tenantId: 'tenant_acme', userId: 'user_2', role: 'admin', joinedAt: '2024-02-10T00:00:00Z' },
]);

const apiKeys = createMemoryCollection<ApiKey>([]);

export class InMemoryTenantRepository implements TenantRepository {
  async getTenant(id: TenantId): Promise<Tenant | null> {
    return tenants.get(id) ?? null;
  }

  async listMembers(tenantId: TenantId): Promise<TenantMember[]> {
    return members.all().filter((member) => member.tenantId === tenantId);
  }

  async listApiKeys(tenantId: TenantId): Promise<ApiKey[]> {
    return apiKeys.all().filter((key) => key.tenantId === tenantId);
  }
}

export const tenantsRepository = new InMemoryTenantRepository();
