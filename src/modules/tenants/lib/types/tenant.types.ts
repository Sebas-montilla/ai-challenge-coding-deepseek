export type TenantId = string;

export type MemberRole = 'owner' | 'admin' | 'viewer';

export interface Tenant {
  id: TenantId;
  name: string;
  slug: string;
  createdAt: string;
}

export interface TenantMember {
  id: string;
  tenantId: TenantId;
  userId: string;
  role: MemberRole;
  joinedAt: string;
}

export interface ApiKey {
  id: string;
  tenantId: TenantId;
  name: string;
  prefix: string;
  last4: string;
  createdAt: string;
  revokedAt: string | null;
}
