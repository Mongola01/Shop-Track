import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Package, ShoppingCart, Bell, Users, RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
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

export default function BottomNav() {
  const { isAdmin } = useAuth();
  const items = isAdmin ? [...navItems, ...adminItems] : navItems;

  return (
    <nav
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[1024px] z-30 safe-bottom"
      style={{ backgroundColor: 'var(--bg-surface)', borderTop: '1px solid var(--border-app)' }}
    >
      <div className={cn('grid py-2', items.length === 6 ? 'grid-cols-6' : 'grid-cols-4')}>
        {items.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => cn(
              'flex flex-col items-center gap-1 py-1.5 px-1 transition-all duration-150',
              isActive ? 'text-blue-600 dark:text-blue-400 font-semibold' : 'text-muted hover:text-heading'
            )}
          >
            {({ isActive }) => (
              <>
                <span className={cn(
                  'p-1.5 rounded-xl transition-all',
                  isActive && 'bg-blue-500/15'
                )}>
                  <Icon size={20} strokeWidth={isActive ? 2.5 : 1.8} />
                </span>
                <span className="text-[10px] font-medium">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
