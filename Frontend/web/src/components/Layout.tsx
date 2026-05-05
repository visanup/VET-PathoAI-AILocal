import { Outlet, Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Upload,
  History,
  Settings,
  User,
  LogOut,
  ChevronRight,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useMsal } from '@azure/msal-react';
import JobStatusTracker from './JobStatusTracker';
import { clearMockSession, getMockSession, isMockAuthMode } from '../utils/mock-auth';
import { useSession } from '../hooks/useSession';

const getTenantId = (account: { idTokenClaims?: Record<string, unknown>; tenantId?: string } | undefined) => {
  const claims = account?.idTokenClaims;
  const tenantId = claims?.['tenantId'];
  const tid = claims?.['tid'];

  if (typeof tenantId === 'string' && tenantId) {
    return tenantId;
  }

  if (typeof tid === 'string' && tid) {
    return tid;
  }

  if (typeof account?.tenantId === 'string' && account.tenantId) {
    return account.tenantId;
  }

  return import.meta.env.VITE_DEFAULT_TENANT_ID || 'tenant-01';
};

const SidebarItem = ({
  to,
  icon: Icon,
  label,
  active,
}: {
  to: string;
  icon: LucideIcon;
  label: string;
  active: boolean;
}) => (
  <Link
    to={to}
    className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-300 ${
      active 
        ? 'bg-active-menu text-white shadow-lg shadow-primary/20'
        : 'text-on-surface-variant hover:bg-surface-container-highest/50'
    }`}
  >
    <Icon size={20} strokeWidth={active ? 2.5 : 2} />
    <span className={`font-inter ${active ? 'font-semibold' : 'font-medium'}`}>{label}</span>
    {active && <ChevronRight size={16} className="ml-auto opacity-70" />}
  </Link>
);

const getRoleBadgeClasses = (role: string) => {
  const normalized = role.toLowerCase();

  if (normalized.includes('manager')) {
    return 'bg-status-manager-bg text-status-manager-text';
  }

  if (normalized.includes('admin') || normalized.includes('critical')) {
    return 'bg-status-critical-bg text-status-critical-text';
  }

  if (normalized.includes('active') || normalized.includes('success')) {
    return 'bg-status-success-bg text-status-success-text';
  }

  return 'bg-status-other-bg text-status-other-text';
};

const Layout = () => {
  const location = useLocation();
  const msal = useMsal();
  const { principal } = useSession();
  const mockSession = getMockSession();
  const isMockAuth = isMockAuthMode();

  const mockAccount = {
    name: mockSession?.name || 'Test Pathologist',
    tenantId: mockSession?.tenantId || import.meta.env.VITE_DEFAULT_TENANT_ID || 'tenant-01',
    idTokenClaims: {
      roles: mockSession?.roles || ['admin'],
    },
  };

  const account = isMockAuth
    ? mockAccount
    : ((msal.accounts[0] as typeof mockAccount & { idTokenClaims?: Record<string, unknown> }) ||
      mockAccount);

  const tenantId = getTenantId(account);
  const primaryRole = principal?.role || 'member';
  const isAdmin = primaryRole === 'admin';

  const handleLogout = () => {
    if (isMockAuth) {
      clearMockSession();
      window.location.href = '/auth/login';
      return;
    }

    void msal.instance.logoutRedirect({
      postLogoutRedirectUri: `${window.location.origin}/auth/login`,
    });
  };

  return (
    <div className="flex h-screen bg-surface font-inter">
      {/* Level 1: Sidebar (Surface Container Low) */}
      <aside className="w-72 bg-surface-container-low flex flex-col p-6 border-r border-outline-variant/15">
        <div className="flex items-center gap-4 px-2 py-8 mb-6">
          <div className="w-12 h-12 primary-gradient rounded-xl flex items-center justify-center text-white font-manrope font-bold text-2xl shadow-inner">
            V
          </div>
          <div className="flex flex-col">
            <span className="font-manrope font-extrabold text-xl tracking-tight text-on-surface">VET-PathoAI</span>
            <span className="text-[10px] text-on-surface-variant font-bold uppercase tracking-[0.15em] opacity-70">The Digital Pathologist</span>
          </div>
        </div>

        <nav className="flex flex-col gap-1.5 flex-grow">
          <SidebarItem to="/" icon={LayoutDashboard} label="Dashboard" active={location.pathname === '/'} />
          <SidebarItem
            to="/upload"
            icon={Upload}
            label="Analysis"
            active={location.pathname === '/upload'}
          />
          <SidebarItem
            to="/jobs"
            icon={History}
            label="Diagnostic History"
            active={location.pathname === '/jobs'}
          />
          <div className="mt-auto pt-6 border-t border-outline-variant/15">
            {isAdmin && (
              <SidebarItem
                to="/settings"
                icon={Settings}
                label="Lab Settings"
                active={location.pathname === '/settings'}
              />
            )}
          </div>
        </nav>
      </aside>

      <main className="flex-grow flex flex-col overflow-hidden bg-surface">
        {/* Header (Surface) */}
        <header className="h-20 bg-surface flex items-center justify-between px-10 border-b border-outline-variant/10">
          <div>
            <h1 className="text-sm font-manrope font-bold uppercase tracking-widest text-on-surface-variant/60">
              {location.pathname === '/' && 'Diagnostic Dashboard'}
              {location.pathname === '/upload' && 'New Specimen Analysis'}
              {location.pathname === '/jobs' && 'Diagnostic Archive'}
              {location.pathname.startsWith('/results') && 'Result Report'}
            </h1>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-4 px-4 py-2 rounded-2xl bg-surface-container-low border border-outline-variant/10 shadow-sm">
              <div className="w-9 h-9 rounded-full primary-gradient text-white flex items-center justify-center shadow-md">
                <User size={18} strokeWidth={2.5} />
              </div>
              <div className="flex flex-col pr-4 border-r border-outline-variant/20">
                <span className="text-sm font-manrope font-bold text-on-surface">
                  {principal?.name || account?.name || 'Pathologist'}
                </span>
                <span
                  className={`inline-flex w-fit mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${getRoleBadgeClasses(
                    primaryRole,
                  )}`}
                >
                  {primaryRole}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] text-on-surface-variant font-bold uppercase tracking-tighter opacity-50">Tenant</span>
                <span className="text-xs font-mono font-bold text-primary">{tenantId}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="p-2.5 text-on-surface-variant hover:text-error hover:bg-error-container/20 rounded-xl transition-all duration-200 group"
              title="Logout"
            >
              <LogOut size={22} className="group-hover:scale-110 transition-transform" />
            </button>
          </div>
        </header>

        {/* Content Area */}
        <section className="flex-grow overflow-y-auto bg-surface relative">
          <div className="max-w-7xl mx-auto p-10">
            <Outlet />
          </div>
        </section>
      </main>
      <JobStatusTracker />
    </div>
  );
};

export default Layout;
