import { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { authApi } from '../../lib/api/auth';
import { useToast } from '../../context/ToastContext';
import { config } from '../../lib/config';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();

  const token = searchParams.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});

  const validate = () => {
    const next: typeof errors = {};
    if (!password) next.password = 'New password is required';
    else if (password.length < config.minPasswordLength) next.password = `Password must be at least ${config.minPasswordLength} characters`;
    if (!confirm) next.confirm = 'Please confirm your password';
    else if (password !== confirm) next.confirm = 'Passwords do not match';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setError('');
    setLoading(true);
    try {
      await authApi.resetPassword(token, password);
      toast.success('Password reset successfully!');
      navigate('/login');
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Reset failed. Token may be expired.');
    } finally {
      setLoading(false);
    }
  };

  if (!token) return (
    <div className="app-shell min-h-dvh flex items-center justify-center px-6 text-center">
      <div>
        <p className="text-red-400 mb-4">Invalid or missing reset token.</p>
        <Link to="/login" className="text-blue-400">Back to login</Link>
      </div>
    </div>
  );

  return (
    <div className="app-shell min-h-dvh flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-[400px]">
        <h1 className="text-2xl font-bold text-heading mb-1">Set new password</h1>
        <p className="text-sm text-muted mb-6">Choose a strong password for your account.</p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input label="New Password" id="new-password" type="password" placeholder="••••••••"
            value={password} onChange={(e) => setPassword(e.target.value)}
            icon={<Lock size={15} />} error={errors.password} required minLength={config.minPasswordLength} />
          <Input label="Confirm Password" id="confirm-password" type="password" placeholder="••••••••"
            value={confirm} onChange={(e) => setConfirm(e.target.value)}
            icon={<Lock size={15} />} error={errors.confirm} required />
          {error && <p className="text-sm text-red-400">{error}</p>}
          <Button type="submit" fullWidth size="lg" loading={loading}>Reset password</Button>
        </form>
      </div>
    </div>
  );
}
