import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { MsalProvider, AuthenticatedTemplate, UnauthenticatedTemplate } from '@azure/msal-react';
import { PublicClientApplication } from '@azure/msal-browser';
import type { ReactNode } from 'react';

import theme from './theme';
import { msalConfig } from './authConfig';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import UploadPage from './pages/UploadPage';
import JobsPage from './pages/JobsPage';
import ResultsPage from './pages/ResultsPage';
import LoginPage from './pages/LoginPage';
import SettingsPage from './pages/SettingsPage';
import ForbiddenPage from './pages/ForbiddenPage';
import { isMockAuthMode, loadMockSession } from './utils/mock-auth';
import { SessionProvider, useSession } from './hooks/useSession';

const msalInstance = new PublicClientApplication(msalConfig);
const loginPath = '/auth/login';

const ProtectedRoute = ({ children }: { children: ReactNode }) => {
  if (isMockAuthMode()) {
    return <>{children}</>;
  }

  return (
    <>
      <AuthenticatedTemplate>{children}</AuthenticatedTemplate>
      <UnauthenticatedTemplate>
        <Navigate to={loginPath} replace />
      </UnauthenticatedTemplate>
    </>
  );
};

const RoleProtectedRoute = ({
  children,
  requiredRole,
}: {
  children: ReactNode;
  requiredRole: string;
}) => {
  const { principal, loading } = useSession();

  if (loading) {
    return null;
  }

  if (!principal) {
    return <Navigate to={loginPath} replace />;
  }

  if (principal.role !== requiredRole) {
    return <Navigate to="/forbidden" replace />;
  }

  return <>{children}</>;
};

const App = () => {
  return (
    <MsalProvider instance={msalInstance}>
      <SessionProvider>
        <ThemeProvider theme={theme}>
          <CssBaseline />
          <BrowserRouter>
            <Routes>
              <Route
                path={loginPath}
                element={
                  loadMockSession() ? (
                    <Navigate to="/" replace />
                  ) : (
                    <>
                      <UnauthenticatedTemplate>
                        <LoginPage />
                      </UnauthenticatedTemplate>
                      <AuthenticatedTemplate>
                        <Navigate to="/" replace />
                      </AuthenticatedTemplate>
                    </>
                  )
                }
              />
              <Route path="/login" element={<Navigate to={loginPath} replace />} />

              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <Layout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Dashboard />} />
                <Route path="upload" element={<UploadPage />} />
                <Route path="jobs" element={<JobsPage />} />
                <Route path="results/:jobId" element={<ResultsPage />} />
                <Route
                  path="settings"
                  element={
                    <RoleProtectedRoute requiredRole="admin">
                      <SettingsPage />
                    </RoleProtectedRoute>
                  }
                />
              </Route>
              <Route path="/forbidden" element={<ForbiddenPage />} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </ThemeProvider>
      </SessionProvider>
    </MsalProvider>
  );
};

export default App;
