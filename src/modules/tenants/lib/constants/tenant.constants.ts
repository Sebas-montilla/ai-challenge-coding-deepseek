import type { MemberRole } from '../types/tenant.types';

export const MEMBER_ROLES: readonly MemberRole[] = ['owner', 'admin', 'viewer'] as const;

export const MEMBER_ROLE_LABELS: Record<MemberRole, string> = {
  owner: 'Owner',
  admin: 'Admin',
  viewer: 'Viewer',
};
