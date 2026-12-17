# PulseLedger

Multi-tenant subscription billing and usage metering application.

Structured with **Screaming Architecture** for Next.js (App Router). The folder tree
screams the business domains — `billing`, `metering`, `tenants` — rather than technical
layers (`hooks/`, `utils/`, `components/`).

## Stack

- Next.js (App Router), TypeScript (strict), Tailwind CSS
- TanStack Query (client data fetching)
- Zod (validation)

## Directory structure

```
src/
├── app/                                  ← Next.js App Router — thin route files only
│   ├── layout.tsx                        ← root layout (fonts, providers)
│   ├── page.tsx                          → redirects to /billing
│   ├── globals.css
│   ├── (dashboard)/
│   │   ├── layout.tsx
│   │   ├── billing/
│   │   │   ├── page.tsx                  → BillingScreen
│   │   │   └── invoices/[invoiceId]/page.tsx → InvoiceDetailScreen
│   │   ├── metering/
│   │   │   └── page.tsx                  → MeteringScreen
│   │   └── tenants/
│   │       └── page.tsx                  → TenantsScreen
│   └── api/
│       ├── billing/invoices/route.ts     → GET (list invoices)
│       └── metering/
│           ├── events/route.ts           → POST (ingest usage events)
│           └── quota/route.ts            → GET (quota status)
├── modules/                              ← all feature code lives here
│   ├── tenants/
│   │   ├── index.ts                      ← public barrel
│   │   ├── lib/
│   │   │   ├── types/                    ← tenant.types.ts, tenant.repository.types.ts
│   │   │   ├── constants/                ← tenant.constants.ts
│   │   │   └── services/                 ← tenants.service.ts, tenants.repository.service.ts
│   │   ├── components/                   ← tenant-role-badge.tsx
│   │   └── screens/                      ← tenants-screen.tsx
│   ├── billing/
│   │   ├── index.ts                      ← public barrel
│   │   ├── lib/
│   │   │   ├── types/                    ← plan, invoice, payment, proration, repository
│   │   │   ├── constants/                ← invoice.constants.ts
│   │   │   ├── schemas/                  ← invoice-form.schema.ts
│   │   │   ├── services/                 ← invoicing, proration, repository impl
│   │   │   ├── actions/                  ← generate-invoice.action.ts, record-payment.action.ts
│   │   │   └── hooks/                    ← use-invoices.hook.ts
│   │   ├── components/                   ← invoice-status-badge.tsx, invoice-card/
│   │   └── screens/                      ← billing-screen.tsx, invoice-detail-screen.tsx
│   └── metering/
│       ├── index.ts                      ← public barrel
│       ├── lib/
│       │   ├── types/                    ← usage-event, quota, overage, repository
│       │   ├── constants/                ← quota.constants.ts
│       │   ├── schemas/                  ← usage-event.schema.ts
│       │   ├── services/                 ← metering.service.ts, metering.repository.service.ts
│       │   └── hooks/                    ← use-quota.hook.ts
│       ├── components/                   ← quota-meter.tsx, overage-alert.tsx
│       └── screens/                      ← metering-screen.tsx
└── common/                               ← shared infrastructure (no domain logic)
    └── lib/
        ├── constants/                    ← query keys (index.ts, billing/, metering/)
        ├── db/                           ← data-access primitives (stand-in for Prisma/Drizzle)
        ├── utils/                        ← format-currency.util.ts
        └── providers/                    ← query.provider.tsx
```

## Domain boundaries (enforced)

Each domain module exposes a single public surface: its root `index.ts` barrel.

1. **A module may only import another module via that module's barrel**
   (`@/modules/<name>`), and only from the symbols the barrel exports.

2. **`lib/` internals are private.** `services/`, `hooks/`, `constants/`, `utils/`,
   `stores/`, `schemas/`, and `actions/` are never imported across module boundaries by
   deep path (`@/modules/<name>/lib/...`). Intra-module imports are relative.

3. **`common/` holds shared infrastructure only** — query keys, db primitives, utils,
   providers. It never contains domain logic.

4. **`app/` routes stay thin** — they only parse/redirect and delegate to a module's
   public use-cases or screens. No business logic, data fetching, or components live here.

5. **Cross-domain coupling is type-only and one-directional:**
   - `billing` → `tenants` (uses the public `TenantId` type)
   - `metering` → `tenants` (uses the public `TenantId` type)
   - `billing` ⟷ `metering` are **decoupled** — quota limits are passed into `metering`
     as plain values, never imported from `billing`'s internals.

### Optional ESLint enforcement

The barrel convention can be mechanically enforced with `no-restricted-imports`:

```jsonc
// eslint.config.mjs (flat config)
{
  "rules": {
    "no-restricted-imports": [
      "error",
      {
        "patterns": [
          {
            "group": ["@/modules/*/lib/*"],
            "message": "Do not import another module's internals. Import from the module's public barrel (@/modules/<name>) instead."
          }
        ]
      }
    ]
  }
}
```

Because intra-module imports are relative, this rule only ever fires on cross-module
deep imports — exactly what the boundary forbids.

## Server vs. client boundary

| Code                        | Location               | Directive     |
|-----------------------------|------------------------|---------------|
| Data access / use-cases     | `lib/services/`        | none (server) |
| Server Actions              | `lib/actions/`         | `"use server"`|
| TanStack Query hooks        | `lib/hooks/`           | `"use client"`|
| Screen components (server)  | `screens/`             | none (default)|
| Interactive UI              | `components/`          | `"use client"` only when needed |

## Getting started

```bash
npm install
npm run typecheck   # tsc --noEmit
npm run dev
```

