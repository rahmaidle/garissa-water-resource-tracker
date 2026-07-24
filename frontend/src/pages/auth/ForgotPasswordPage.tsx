import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Waves, Loader2 } from 'lucide-react';
import api from '@/lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setMessage(data.message);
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
          <h1 className="font-display text-xl font-semibold text-ink mb-1">Reset your password</h1>
          <p className="text-sm text-teal-600 mb-6">Enter your email and we'll send you a reset link.</p>
          {message && <div className="mb-4 rounded-md bg-teal-50 border border-teal-200 px-3 py-2 text-sm text-teal-700">{message}</div>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <input type="email" required className="input-field" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            <button type="submit" disabled={submitting} className="btn-primary w-full">
              {submitting && <Loader2 className="animate-spin" size={16} />}
              Send reset link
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
