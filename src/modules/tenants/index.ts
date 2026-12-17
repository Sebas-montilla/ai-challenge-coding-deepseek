// Public API of the `tenants` module.
//
// Other modules may only import from this barrel — never from a deep path such as
// `@/modules/tenants/lib/services/...`. Everything below is part of the stable
// contract; everything not exported here is private to the module.

export * from './lib/types/tenant.types';
export { getTenant, listMembers, listApiKeys } from './lib/services/tenants.service';
export { OverageGraceBanner } from './components/overage-grace-banner';
export { default as TenantsScreen } from './screens/tenants-screen';
