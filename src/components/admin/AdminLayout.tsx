import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  GraduationCap,
  ExternalLink,
  FileEdit,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  Target,
  UserCog,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { BrandLogo } from '../BrandLogo';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { AppRole } from '../../types';

const NAV_ITEMS: {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: AppRole[];
}[] = [
  { to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard, roles: ['super_admin', 'manager', 'employee'] },
  { to: '/admin/customers', label: 'Customers', icon: Users, roles: ['super_admin', 'manager', 'employee'] },
  { to: '/admin/leads', label: 'Leads & CRM', icon: Target, roles: ['super_admin', 'manager', 'employee'] },
  { to: '/admin/projects', label: 'Projects & Tasks', icon: FolderKanban, roles: ['super_admin', 'manager', 'employee'] },
  { to: '/admin/finance', label: 'Finance', icon: Wallet, roles: ['super_admin', 'manager'] },
  { to: '/admin/team', label: 'Team & Roles', icon: UserCog, roles: ['super_admin'] },
  { to: '/admin/classroom', label: 'Classroom & Doubts', icon: GraduationCap, roles: ['super_admin', 'manager'] },
  { to: '/admin/content', label: 'Website CMS', icon: FileEdit, roles: ['super_admin', 'manager'] },
  { to: '/admin/settings', label: 'Settings & Security', icon: Settings, roles: ['super_admin', 'manager'] },
];

export const AdminLayout: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const { user, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');
  const location = useLocation();
  const navigate = useNavigate();

  const visibleNavItems = NAV_ITEMS.filter((item) => user && item.roles.includes(user.role));
  const currentNav =
    visibleNavItems.find((item) => location.pathname.startsWith(item.to)) || NAV_ITEMS[0];

  const handleLogout = async () => {
    await signOut();
    navigate('/admin/login', { replace: true });
  };

  const initials = (user?.fullName || 'EA')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className={theme === 'dark' ? 'dark' : ''}>
      <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-navy-950/60 backdrop-blur-sm lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <aside
          className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-72 bg-navy-950 text-slate-200 border-r border-white/10 flex flex-col transition-transform duration-200 ease-out ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="h-16 px-5 flex items-center justify-between border-b border-white/10 shrink-0">
            <Link to="/admin/dashboard" onClick={() => setSidebarOpen(false)}>
              <BrandLogo subtitle="Business Console" />
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="px-4 pt-4 pb-2">
            <div className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 flex items-center gap-2 text-xs text-emerald-300">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span className="truncate font-medium">
                RLS Verified &bull; {(user?.role || '').replace('_', ' ')}
              </span>
            </div>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium transition-colors min-h-[44px] ${
                      isActive
                        ? 'bg-gold-400 text-navy-950 font-semibold shadow-sm'
                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="p-4 border-t border-white/10 space-y-2 shrink-0">
            <Link
              to="/"
              className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-200 transition-colors min-h-[44px]"
            >
              <span>View Public Website</span>
              <ExternalLink className="w-3.5 h-3.5 text-gold-300" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-rose-300 hover:bg-rose-500/15 transition-colors min-h-[44px]"
            >
              <span>Sign Out</span>
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </aside>

        <div className="flex-1 min-w-0 flex flex-col">
          <header className="sticky top-0 z-30 h-16 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open menu"
                className="lg:hidden p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 min-w-[44px] min-h-[44px] flex items-center justify-center"
              >
                <Menu className="w-5 h-5" />
              </button>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                {currentNav.label}
              </h1>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <div className="hidden md:flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 w-56 lg:w-64">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={quickSearch}
                  onChange={(e) => setQuickSearch(e.target.value)}
                  placeholder="Quick search..."
                  className="bg-transparent text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none w-full"
                />
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle dark or light theme"
                className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4 text-gold-400" /> : <Moon className="w-4 h-4" />}
              </button>

              <button
                type="button"
                aria-label="Notifications"
                className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
              >
                <Bell className="w-4 h-4" />
              </button>

              <div className="hidden sm:flex items-center gap-2.5 pl-2 border-l border-slate-200 dark:border-slate-800">
                <div className="w-9 h-9 rounded-xl bg-navy-900 dark:bg-gold-400 text-gold-400 dark:text-navy-950 font-bold text-xs flex items-center justify-center">
                  {initials}
                </div>
                <div className="leading-tight">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">
                    {user?.fullName}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 capitalize">
                    {(user?.role || '').replace('_', ' ')}
                  </p>
                </div>
              </div>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
};
