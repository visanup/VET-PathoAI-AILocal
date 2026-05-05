export interface MockSession {
  name: string;
  email: string;
  tenantId: string;
  roles: string[];
}

const MOCK_SESSION_KEY = 'vet-pathoai-mock-session';

const isRoleValue = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

const normalizeRoles = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    const roles = value
      .filter(isRoleValue)
      .map((role) => role.trim().toLowerCase());

    return roles.length > 0 ? Array.from(new Set(roles)) : ['admin'];
  }

  if (typeof value === 'string') {
    const roles = value
      .split(',')
      .map((role) => role.trim().toLowerCase())
      .filter(Boolean);

    return roles.length > 0 ? Array.from(new Set(roles)) : ['admin'];
  }

  return ['admin'];
};

const parseMockSession = (value: unknown): MockSession | null => {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const candidate = value as Record<string, unknown>;

  if (
    typeof candidate.name !== 'string' ||
    typeof candidate.email !== 'string' ||
    typeof candidate.tenantId !== 'string'
  ) {
    return null;
  }

  return {
    name: candidate.name,
    email: candidate.email,
    tenantId: candidate.tenantId,
    roles: normalizeRoles(candidate.roles),
  };
};

const getSearchParams = () => new URLSearchParams(window.location.search);

const buildMockSessionFromEnv = (): MockSession | null => {
  if (import.meta.env.VITE_ENABLE_MOCK_AUTH !== 'true') {
    return null;
  }

  return {
    name: import.meta.env.VITE_MOCK_NAME || 'Dev Pathologist',
    email: import.meta.env.VITE_MOCK_EMAIL || 'dev.pathologist@vet-patho.ai',
    tenantId: import.meta.env.VITE_MOCK_TENANT_ID || import.meta.env.VITE_DEFAULT_TENANT_ID || 'tenant-01',
    roles: normalizeRoles(import.meta.env.VITE_MOCK_ROLES),
  };
};

export const loadMockSession = (): MockSession | null => {
  const rawValue = window.localStorage.getItem(MOCK_SESSION_KEY);
  if (!rawValue) {
    return buildMockSessionFromEnv();
  }

  try {
    return parseMockSession(JSON.parse(rawValue)) || buildMockSessionFromEnv();
  } catch {
    return buildMockSessionFromEnv();
  }
};

export const buildMockSessionFromUrl = (): MockSession | null => {
  const searchParams = getSearchParams();
  if (searchParams.get('mock_auth') !== 'true') {
    return null;
  }

  return {
    name: searchParams.get('mock_name') || 'Test Pathologist',
    email: searchParams.get('mock_email') || 'pathologist@vet-patho.ai',
    tenantId: searchParams.get('mock_tenant') || import.meta.env.VITE_DEFAULT_TENANT_ID || 'tenant-01',
    roles: normalizeRoles(searchParams.get('mock_roles')),
  };
};

export const saveMockSession = (session: MockSession) => {
  window.localStorage.setItem(MOCK_SESSION_KEY, JSON.stringify(session));
};

export const clearMockSession = () => {
  window.localStorage.removeItem(MOCK_SESSION_KEY);
};

export const getMockSession = (): MockSession | null =>
  buildMockSessionFromUrl() || loadMockSession();

export const isMockAuthMode = () => getMockSession() !== null;

export const getMockRoles = () => getMockSession()?.roles || [];
