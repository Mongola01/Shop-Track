import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, Sun, Moon } from 'lucide-react';
import { authApi } from '../../lib/api/auth';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useTheme } from '../../context/ThemeContext';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Logo from '../../components/ui/Logo';

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const toast = useToast();
  const { theme, toggleTheme } = useTheme();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  // Check if system requires initial admin setup
  useEffect(() => {
    authApi.status().then((res) => {
      if (res.data?.setupCompleted === false) {
        navigate('/setup');
      }
    }).catch(() => {
      // Ignore network errors on splash check
    });
  }, [navigate]);

  const validate = () => {
    const next: typeof errors = {};
    if (!email.trim()) next.email = 'Email or username is required';
    if (!password) next.password = 'Password is required';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!validate()) return;
    setLoading(true);
    try {
      const res = await authApi.login(email, password);
      const { access_token, refresh_token } = res.data;
      const profile = await authApi.me(access_token);
      const user = profile.data;
      login(access_token, refresh_token, user);
      toast.success(`Welcome back, ${user.username}!`);
      navigate('/dashboard');
    } catch (err: any) {
      const msg = err.response?.data?.message ?? 'Invalid credentials';
      setError(Array.isArray(msg) ? msg[0] : msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center px-4 py-8 app-bg">
      {/* Theme Toggle Top Right */}
      <div className="absolute top-4 right-4">
        <button
          onClick={toggleTheme}
          className="p-2 rounded-md border border-[var(--border-app)] hover:bg-black/5 dark:hover:bg-white/5 text-muted hover:text-heading transition-colors"
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {theme === 'dark' ? <Sun size={16} className="text-amber-400" /> : <Moon size={16} className="text-blue-600" />}
        </button>
      </div>

      {/* Logo & Header */}
      <div className="mb-6 flex flex-col items-center text-center">
        <Logo size="xl" variant="full" className="mb-2" />
        <p className="text-xs text-muted mt-1 font-medium">Point of Sale &amp; Inventory Management</p>
      </div>

      {/* Login Card */}
      <div className="w-full max-w-[400px] card-panel p-6 shadow-md">
        <div className="mb-5">
          <h2 className="text-base font-bold text-heading tracking-tight">Welcome back</h2>
          <p className="text-xs text-muted mt-1">Sign in to manage your shop</p>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input
            label="Username or Email"
            id="login-username"
            type="text"
            placeholder="admin or user@store.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            icon={<Mail size={15} />}
            error={errors.email}
            required
            autoComplete="email"
          />
          <Input
            label="Password"
            id="login-password"
            type={showPassword ? 'text' : 'password'}
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            icon={<Lock size={15} />}
            rightElement={
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="p-0.5 hover:text-heading">
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            }
            error={errors.password}
            required
            autoComplete="current-password"
          />

          <div className="flex items-center justify-between text-xs font-mono">
            <label className="flex items-center gap-2 text-muted cursor-pointer">
              <input type="checkbox" className="rounded accent-blue-600 cursor-pointer" />
              Remember me
            </label>
            <Link to="/forgot-password" className="text-blue-600 dark:text-blue-400 hover:underline">
              Forgot Password?
            </Link>
          </div>

          {error && (
            <p className="text-xs text-[var(--status-danger-text)] text-center py-2 px-3 rounded-md bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] font-medium">
              {error}
            </p>
          )}

          <Button type="submit" fullWidth size="lg" loading={loading} className="mt-1 font-mono uppercase tracking-wider">
            Sign In →
          </Button>

          <div className="pt-3 mt-1 border-t border-[var(--border-app)] text-center">
            <p className="text-xs text-muted">
              First time setting up ShopTrack?{' '}
              <Link to="/setup" className="text-blue-600 dark:text-blue-400 font-semibold hover:underline inline-flex items-center gap-1 font-mono">
                Initial Setup →
              </Link>
            </p>
          </div>
        </form>
      </div>

      <p className="text-[11px] font-mono text-dim mt-6">ShopTrack · Enterprise Retail POS</p>
    </div>
  );
}
