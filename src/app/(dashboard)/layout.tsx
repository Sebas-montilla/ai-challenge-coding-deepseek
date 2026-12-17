import Link from 'next/link';
import type { ReactNode } from 'react';
import { OverageGraceBanner } from '@/modules/tenants';

const NAV_LINKS = [
  { href: '/billing', label: 'Billing' },
  { href: '/metering', label: 'Metering' },
  { href: '/tenants', label: 'Team' },
];

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <nav className="mx-auto flex max-w-5xl items-center gap-6 px-6 py-4">
          <span className="font-semibold">PulseLedger</span>
          {NAV_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="text-sm text-slate-600 hover:text-slate-900">
              {link.label}
            </Link>
          ))}
        </nav>
        <OverageGraceBanner tenantId="tenant_acme" />
      </header>
      <main className="mx-auto max-w-5xl px-6 py-8">{children}</main>
    </div>
  );
}
