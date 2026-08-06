import { type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, User, Sun, Moon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

interface TopBarProps {
  title: string;
  subtitle?: string;
  rightElement?: ReactNode;
}

export default function TopBar({ title, subtitle, rightElement }: TopBarProps) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header
      className="sticky top-0 z-20 px-6 py-4 safe-top transition-colors duration-150"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderBottom: '1px solid var(--border-app)',
      }}
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-extrabold text-heading tracking-tight">{title}</h1>
          {subtitle && <p className="text-xs text-muted mt-0.5 font-medium">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2">
          {rightElement}
          <button
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="p-2 rounded-md border border-[var(--border-app)] hover:bg-black/5 dark:hover:bg-white/5 text-muted hover:text-heading transition-colors"
          >
            {theme === 'dark' ? <Sun size={15} className="text-amber-400" /> : <Moon size={15} className="text-blue-600" />}
          </button>
          <button
            onClick={handleLogout}
            title="Log out"
            className="p-2 rounded-md border border-[var(--border-app)] hover:bg-red-500/10 text-muted hover:text-red-600 dark:hover:text-red-400 transition-colors"
          >
            <LogOut size={15} />
          </button>
        </div>
      </div>
      {user && (
        <div className="flex items-center gap-2 mt-2 pt-2 border-t border-[var(--border-app)]">
          <User size={12} className="text-muted" />
          <span className="text-xs font-mono text-muted">
            {user.username} · <span className="uppercase text-[10px] text-blue-600 dark:text-blue-400 font-semibold">{user.role}</span>
          </span>
        </div>
      )}
    </header>
  );
}
