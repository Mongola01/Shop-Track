import Logo from '../ui/Logo';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Package, ShoppingCart, Bell, Users, RefreshCw, LogOut, User as UserIcon, Sun, Moon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../lib/utils';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/products',  icon: Package,         label: 'Products'  },
  { to: '/sales',     icon: ShoppingCart,    label: 'Sales'     },
  { to: '/alerts',    icon: Bell,            label: 'Alerts'    },
];

const adminItems = [
  { to: '/users',    icon: Users,     label: 'Users'    },
  { to: '/restocks', icon: RefreshCw, label: 'Restocks' },
];

export default function Navigation() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const items = isAdmin ? [...navItems, ...adminItems] : navItems;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const { theme, toggleTheme } = useTheme();

  return (
    <>
      {/* Desktop Sidebar Navigation (Visible on md and larger) */}
      <aside
        className="hidden md:flex flex-col w-64 shrink-0 min-h-screen sticky top-0 h-screen p-5 justify-between transition-colors duration-150"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderRight: '1px solid var(--border-app)',
        }}
      >
        <div className="space-y-6">
          {/* Logo & Brand Header */}
          <div className="px-1 py-1">
            <Logo size="md" />
          </div>

          {/* Navigation Links */}
          <nav className="flex flex-col gap-1 pt-2">
            {items.map(({ to, icon: Icon, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) => cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-md font-medium text-xs tracking-wide transition-colors duration-100',
                  isActive
                    ? 'bg-blue-600/10 text-blue-600 dark:text-blue-400 font-semibold border-l-2 border-blue-600 dark:border-blue-500'
                    : 'text-muted hover:text-heading hover:bg-black/5 dark:hover:bg-white/5'
                )}
              >
                {({ isActive }) => (
                  <>
                    <Icon size={16} strokeWidth={isActive ? 2.2 : 1.8} />
                    <span>{label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* User Profile & Theme Controls */}
        <div className="pt-4 border-t border-[var(--border-app)] space-y-3">
          {/* Theme Toggle Button */}
          <button
            onClick={toggleTheme}
            className="w-full flex items-center justify-between px-3 py-2 rounded-md bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 text-heading text-xs font-medium border border-[var(--border-app)] transition-colors"
          >
            <span className="flex items-center gap-2">
              {theme === 'dark' ? <Moon size={14} className="text-blue-400" /> : <Sun size={14} className="text-amber-500" />}
              {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
            </span>
            <span className="text-[10px] text-muted uppercase tracking-wider font-semibold font-mono">Switch</span>
          </button>

          {user && (
            <>
              <div className="flex items-center gap-3 px-2 pt-1">
                <div className="w-8 h-8 rounded-md bg-black/5 dark:bg-white/5 border border-[var(--border-app)] flex items-center justify-center text-muted shrink-0">
                  <UserIcon size={14} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-heading truncate">{user.username}</p>
                  <p className="text-[11px] text-muted capitalize font-mono">{user.role}</p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-md bg-black/5 dark:bg-white/5 hover:bg-red-500/10 text-muted hover:text-red-600 dark:hover:text-red-400 border border-[var(--border-app)] text-xs font-medium transition-colors"
              >
                <LogOut size={14} /> Log out
              </button>
            </>
          )}
        </div>
      </aside>

      {/* Mobile Bottom Navigation Bar (Visible on screens smaller than md) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 w-full z-30 safe-bottom transition-colors duration-150"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderTop: '1px solid var(--border-app)',
        }}
      >
        <div className={cn('grid py-2', items.length === 6 ? 'grid-cols-6' : 'grid-cols-4')}>
          {items.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => cn(
                'flex flex-col items-center gap-1 py-1.5 px-1 transition-colors duration-100',
                isActive ? 'text-blue-600 dark:text-blue-400 font-semibold' : 'text-muted hover:text-heading'
              )}
            >
              {({ isActive }) => (
                <>
                  <span className={cn(
                    'p-1.5 rounded-md transition-colors',
                    isActive && 'bg-blue-600/10'
                  )}>
                    <Icon size={18} strokeWidth={isActive ? 2.2 : 1.8} />
                  </span>
                  <span className="text-[10px] font-medium tracking-tight">{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </>
  );
}
