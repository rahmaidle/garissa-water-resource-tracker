import { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Waves, Loader2 } from 'lucide-react';
import api from '@/lib/api';

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token') || '';
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.post('/auth/reset-password', { token, newPassword });
      navigate('/login');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to reset password.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-sand px-4">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center gap-2 mb-8">
          <Waves className="text-teal-600" size={28} />
          <span className="font-display text-2xl font-semibold text-teal-900">GWRT</span>
        </div>
        <div className="card p-8">
          <h1 className="font-display text-xl font-semibold text-ink mb-1">Set a new password</h1>
          {error && <div className="mb-4 rounded-md bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</div>}
          <form onSubmit={handleSubmit} className="space-y-4 mt-4">
            <input type="password" required minLength={8} className="input-field" placeholder="New password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
            <button type="submit" disabled={submitting} className="btn-primary w-full">
              {submitting && <Loader2 className="animate-spin" size={16} />}
              Reset password
            </button>
          </form>
          <p className="mt-6 text-center text-sm text-teal-600">
            <Link to="/login" className="font-semibold text-teal-700 hover:underline">Back to sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
