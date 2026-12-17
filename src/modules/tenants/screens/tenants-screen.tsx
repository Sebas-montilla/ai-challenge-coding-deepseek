import { listMembers } from '../lib/services/tenants.service';
import { TenantRoleBadge } from '../components/tenant-role-badge';

const TENANT_ID = 'tenant_acme';

export default async function TenantsScreen() {
  const members = await listMembers(TENANT_ID);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Team &amp; Workspace</h1>
      <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
        {members.map((member) => (
          <li key={member.id} className="flex items-center justify-between px-4 py-3">
            <span className="text-sm">{member.userId}</span>
            <TenantRoleBadge role={member.role} />
          </li>
        ))}
      </ul>
    </div>
  );
}
