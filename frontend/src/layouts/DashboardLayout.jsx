import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  CheckSquare,
  Kanban,
  Users,
  CalendarClock,
  Settings,
  LogOut,
  Menu,
  X,
  Sparkles,
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { Avatar } from '../components/Avatar';
import { RoleBadge } from '../components/Badge';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/tasks', label: 'My Tasks', icon: CheckSquare },
  { to: '/kanban', label: 'Kanban Board', icon: Kanban },
  { to: '/team', label: 'Team Members', icon: Users },
  { to: '/deadlines', label: 'Deadlines', icon: CalendarClock },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const PAGE_TITLES = {
  '/dashboard': 'Workspace Dashboard',
  '/tasks': 'My Tasks',
  '/kanban': 'Kanban Board',
  '/team': 'Team Members',
  '/deadlines': 'Deadlines & Schedule',
  '/settings': 'Account Settings',
};

export const DashboardLayout = () => {
  const { user, logout, isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    toast.info('Signed out of TaskFlow.');
    navigate('/login');
  };

  const currentTitle = PAGE_TITLES[location.pathname] || 'TaskFlow';

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="px-5 py-6 flex items-center justify-between border-b border-white/[0.06]">
        <NavLink to="/" onClick={() => setSidebarOpen(false)}>
          <Logo />
        </NavLink>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-3 py-5 flex-1 space-y-1.5 overflow-y-auto">
        <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Workspace
        </p>
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-violet-600/30 via-indigo-600/20 to-cyan-500/10 text-white border border-violet-400/30 shadow-glow'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.05] border border-transparent'
              }`
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </div>

      <div className="p-4 border-t border-white/[0.06] space-y-3">
        <div className="rounded-xl bg-gradient-to-br from-violet-600/15 via-indigo-600/10 to-cyan-500/10 border border-white/10 p-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-violet-200">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>{isAdmin ? 'Admin Access' : 'Member Access'}</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
            {isAdmin
              ? 'Full control over team tasks, assignments & analytics.'
              : 'Track your assigned tasks, deadlines & Kanban progress.'}
          </p>
        </div>

        <div className="flex items-center gap-3 px-1">
          <Avatar name={user?.name} size="md" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
            <p className="text-xs text-slate-400 truncate">{user?.email}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full btn-secondary justify-center text-xs py-2 text-rose-300 hover:text-rose-200 hover:border-rose-500/30 hover:bg-rose-500/10"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-transparent">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-white/[0.07] bg-[#080c1e]/90 backdrop-blur-2xl sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full bg-[#090e24] border-r border-white/10 z-10">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#070a18]/80 backdrop-blur-xl px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-xl bg-white/[0.05] border border-white/10 text-slate-200 hover:bg-white/10"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="font-display text-lg sm:text-xl font-bold text-white truncate">
                  {currentTitle}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <RoleBadge role={user?.role} />
              <NavLink
                to="/settings"
                className="hidden sm:flex items-center gap-2 rounded-full bg-white/[0.04] border border-white/10 pl-1.5 pr-3 py-1 hover:bg-white/[0.08] transition-colors"
              >
                <Avatar name={user?.name} size="xs" />
                <span className="text-xs font-medium text-slate-200 max-w-[120px] truncate">
                  {user?.name}
                </span>
              </NavLink>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
