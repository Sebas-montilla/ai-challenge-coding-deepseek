import type { TenantRepository } from '../types/tenant.repository.types';
import type { Tenant, TenantId, TenantMember, ApiKey } from '../types/tenant.types';
import { tenantsRepository } from './tenants.repository.service';

export async function getTenant(
  id: TenantId,
  repo: TenantRepository = tenantsRepository,
): Promise<Tenant | null> {
  return repo.getTenant(id);
}

export async function listMembers(
  tenantId: TenantId,
  repo: TenantRepository = tenantsRepository,
): Promise<TenantMember[]> {
  return repo.listMembers(tenantId);
}

export async function listApiKeys(
  tenantId: TenantId,
  repo: TenantRepository = tenantsRepository,
): Promise<ApiKey[]> {
  return repo.listApiKeys(tenantId);
}
