import { MEMBER_ROLE_LABELS } from '../lib/constants/tenant.constants';
import type { MemberRole } from '../lib/types/tenant.types';

const STYLES: Record<MemberRole, string> = {
  owner: 'bg-purple-100 text-purple-800',
  admin: 'bg-blue-100 text-blue-800',
  viewer: 'bg-slate-100 text-slate-700',
};

export function TenantRoleBadge({ role }: { role: MemberRole }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STYLES[role]}`}>
      {MEMBER_ROLE_LABELS[role]}
    </span>
  );
}
