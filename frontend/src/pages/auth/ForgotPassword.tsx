import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft } from 'lucide-react';
import { authApi } from '../../lib/api/auth';
import { useToast } from '../../context/ToastContext';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';

export default function ForgotPassword() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authApi.forgotPassword(email);
      setSent(true);
      toast.success('Reset link sent! Check your email.');
    } catch {
      toast.error('Could not send reset email. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-shell min-h-dvh flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-[400px]">
        <Link to="/login" className="inline-flex items-center gap-2 text-sm text-muted hover:text-heading mb-8 transition-colors">
          <ArrowLeft size={16} /> Back to sign in
        </Link>

        <div className="mb-6">
          <h1 className="text-2xl font-bold text-heading mb-1">Forgot password?</h1>
          <p className="text-sm text-muted">Enter your email and we'll send you a reset link.</p>
        </div>

        {sent ? (
          <div className="p-4 rounded-xl bg-green-500/10 border border-green-500/25 text-green-400 text-sm text-center">
            Check your inbox at <strong>{email}</strong> for the reset link.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Input
              label="Email Address"
              id="forgot-email"
              type="email"
              placeholder="manager@store.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              icon={<Mail size={15} />}
              required
            />
            <Button type="submit" fullWidth size="lg" loading={loading}>
              Send reset link
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
