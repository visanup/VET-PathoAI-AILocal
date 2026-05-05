import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useMsal } from '@azure/msal-react';
import type { ApiEnvelope, SessionPrincipal } from '../types/jobs';
import { getMockSession, isMockAuthMode } from '../utils/mock-auth';
import { useApiClient } from './useApiClient';

interface SessionContextValue {
  principal: SessionPrincipal | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | undefined>(undefined);

const buildFallbackPrincipal = (): SessionPrincipal | null => {
  const mockSession = getMockSession();
  if (!mockSession) {
    return null;
  }

  return {
    sub: mockSession.email,
    name: mockSession.name,
    role: (mockSession.roles[0] as SessionPrincipal['role']) || 'admin',
    auth_mode: 'dev',
  };
};

export const SessionProvider = ({ children }: { children: ReactNode }) => {
  const api = useApiClient();
  const { accounts } = useMsal();
  const mockAuth = isMockAuthMode();
  const [principal, setPrincipal] = useState<SessionPrincipal | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const canResolveSession = mockAuth || accounts.length > 0;

  const refresh = async () => {
    if (!canResolveSession) {
      setPrincipal(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await api.get<ApiEnvelope<SessionPrincipal>>('/api/v1/auth/me');
      setPrincipal(response.data.data);
    } catch (sessionError) {
      const fallbackPrincipal = buildFallbackPrincipal();
      setPrincipal(fallbackPrincipal);
      setError(sessionError instanceof Error ? sessionError.message : 'Unable to resolve session');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
  }, [canResolveSession]);

  const value = useMemo(
    () => ({
      principal,
      loading,
      error,
      refresh,
    }),
    [principal, loading, error],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
};

export const useSession = () => {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return context;
};
