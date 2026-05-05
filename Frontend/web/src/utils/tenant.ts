import { getMockSession } from './mock-auth';

type AccountWithClaims = {
  idTokenClaims?: Record<string, unknown>;
  tenantId?: string;
};

export { isMockAuthMode } from './mock-auth';

export const resolveTenantId = (account?: AccountWithClaims) => {
  const mockSession = getMockSession();

  if (mockSession?.tenantId) {
    return mockSession.tenantId;
  }

  const tenantClaim = account?.idTokenClaims?.['tenantId'];
  const directoryTenant = account?.idTokenClaims?.['tid'];

  if (typeof tenantClaim === 'string' && tenantClaim) {
    return tenantClaim;
  }

  if (typeof directoryTenant === 'string' && directoryTenant) {
    return directoryTenant;
  }

  if (typeof account?.tenantId === 'string' && account.tenantId) {
    return account.tenantId;
  }

  return import.meta.env.VITE_DEFAULT_TENANT_ID || 'tenant-01';
};
