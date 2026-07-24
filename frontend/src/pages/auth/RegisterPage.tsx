import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Waves, Loader2 } from 'lucide-react';
import api from '@/lib/api';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '', role: 'public_user' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function update<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/register', form);
      setSuccess(data.message);
      setTimeout(() => navigate('/login'), 2500);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-sand px-4 py-10">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center gap-2 mb-8">
          <Waves className="text-teal-600" size={28} />
          <span className="font-display text-2xl font-semibold text-teal-900">GWRT</span>
        </div>
        <div className="card p-8">
          <h1 className="font-display text-xl font-semibold text-ink mb-1">Create your account</h1>
          <p className="text-sm text-teal-600 mb-6">Report issues and track water availability in your area.</p>

          {error && <div className="mb-4 rounded-md bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</div>}
          {success && <div className="mb-4 rounded-md bg-teal-50 border border-teal-200 px-3 py-2 text-sm text-teal-700">{success}</div>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-ink mb-1">Full name</label>
              <input required className="input-field" value={form.fullName} onChange={(e) => update('fullName', e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink mb-1">Email address</label>
              <input type="email" required className="input-field" value={form.email} onChange={(e) => update('email', e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink mb-1">Phone number</label>
              <input required placeholder="+2547..." className="input-field" value={form.phone} onChange={(e) => update('phone', e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink mb-1">Password</label>
              <input type="password" required minLength={8} className="input-field" value={form.password} onChange={(e) => update('password', e.target.value)} />
              <p className="mt-1 text-xs text-teal-500">At least 8 characters, including a number.</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-ink mb-1">I am registering as</label>
              <select className="input-field" value={form.role} onChange={(e) => update('role', e.target.value)}>
                <option value="public_user">Member of the public</option>
                <option value="field_officer">Field officer</option>
              </select>
              <p className="mt-1 text-xs text-teal-500">Field officer accounts require administrator approval.</p>
            </div>
            <button type="submit" disabled={submitting} className="btn-primary w-full">
              {submitting && <Loader2 className="animate-spin" size={16} />}
              Create account
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-teal-600">
            Already have an account? <Link to="/login" className="font-semibold text-teal-700 hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
