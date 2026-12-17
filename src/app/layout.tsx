import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { QueryProvider } from '@/common/lib/providers/query.provider';
import './globals.css';

export const metadata: Metadata = {
  title: 'PulseLedger',
  description: 'Multi-tenant subscription billing and usage metering.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
