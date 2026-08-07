import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { User, Mail, Lock, Eye, EyeOff, Sun, Moon } from 'lucide-react';
import { authApi } from '../../lib/api/auth';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useTheme } from '../../context/ThemeContext';
import { config } from '../../lib/config';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Logo from '../../components/ui/Logo';

export default function Setup() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const toast = useToast();
  const { theme, toggleTheme } = useTheme();

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = 'Full name is required';
    if (!username.trim()) next.username = 'Username is required';
    else if (username.length < config.minUsernameLength) next.username = `Username must be at least ${config.minUsernameLength} characters`;
    if (!email.trim()) next.email = 'Email is required';
    if (!password) next.password = 'Password is required';
    else if (password.length < config.minPasswordLength) next.password = `Password must be at least ${config.minPasswordLength} characters`;
    if (password !== confirmPassword) next.confirmPassword = 'Passwords do not match';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);

    try {
      const res = await authApi.setup({ name, username, email, password });
      const { access_token, refresh_token, user } = res.data;
      login(access_token, refresh_token, user);
      toast.success('Admin account created!');
      navigate('/dashboard');
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to complete initial setup';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center p-4 app-bg">
      <div className="absolute top-4 right-4">
        <button
          onClick={toggleTheme}
          className="p-2 rounded-md border border-[var(--border-app)] hover:bg-black/5 dark:hover:bg-white/5 text-muted hover:text-heading transition-colors"
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {theme === 'dark' ? <Sun size={16} className="text-amber-400" /> : <Moon size={16} className="text-blue-600" />}
        </button>
      </div>

      <div className="w-full max-w-[420px] card-panel p-6 sm:p-8 space-y-6 shadow-md">
        <div className="text-center space-y-2 flex flex-col items-center">
          <Logo size="lg" variant="full" className="mx-auto mb-1" />
          <h1 className="text-lg font-extrabold text-heading tracking-tight">Initial System Setup</h1>
          <p className="text-xs text-muted font-medium">
            Create your primary Administrator account to get started with ShopTrack.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <Input
            label="Full Name"
            placeholder="John Doe"
            value={name}
            onChange={(e) => setName(e.target.value)}
            icon={<User size={15} />}
            error={errors.name}
            required
          />

          <Input
            label="Username"
            placeholder="admin"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            icon={<User size={15} />}
            error={errors.username}
            required
            minLength={config.minUsernameLength}
          />

          <Input
            label="Email Address"
            type="email"
            placeholder="admin@shoptrack.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            icon={<Mail size={15} />}
            error={errors.email}
            required
          />

          <Input
            label="Master Password"
            type={showPassword ? 'text' : 'password'}
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            icon={<Lock size={15} />}
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-muted hover:text-heading"
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            }
            error={errors.password}
            required
          />

          <Input
            label="Confirm Password"
            type={showPassword ? 'text' : 'password'}
            placeholder="••••••••"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            icon={<Lock size={15} />}
            error={errors.confirmPassword}
            required
          />

          <Button type="submit" loading={loading} className="w-full mt-2 font-mono uppercase tracking-wider">
            Create Admin Account
          </Button>
        </form>

        <div className="text-center pt-1 border-t border-[var(--border-app)]">
          <Link to="/login" className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-mono">
            Already configured? Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}
