import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Waves, Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
 
// sessionStorage survives a real browser refresh but our effect's cleanup
// (which removes this key) always runs when the user leaves the page via
// in-app navigation. So: key already present on mount => this mount was
// caused by an actual page reload, not a click from elsewhere in the app.
const LOGIN_SESSION_KEY = 'gwrt_login_page_open';
 
export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
 
  useEffect(() => {
    const wasAlreadyOpen = sessionStorage.getItem(LOGIN_SESSION_KEY) === '1';
    if (wasAlreadyOpen) {
      sessionStorage.removeItem(LOGIN_SESSION_KEY);
      navigate('/', { replace: true });
      return;
    }
    sessionStorage.setItem(LOGIN_SESSION_KEY, '1');
    return () => {
      sessionStorage.removeItem(LOGIN_SESSION_KEY);
    };
  }, [navigate]);
 
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      if (user.role === 'admin') navigate('/admin');
      else if (user.role === 'field_officer') navigate('/officer');
      else navigate('/portal');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to sign in. Please try again.');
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
          <h1 className="font-display text-xl font-semibold text-ink mb-1">Welcome back</h1>
          <p className="text-sm text-teal-600 mb-6">Sign in to track water resources across Garissa County.</p>
 
          {error && <div className="mb-4 rounded-md bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</div>}
 
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-ink mb-1">Email address</label>
              <input type="email" required className="input-field" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-sm font-medium text-ink">Password</label>
                <Link to="/forgot-password" className="text-xs text-teal-600 hover:underline">Forgot password?</Link>
              </div>
              <input type="password" required className="input-field" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
            </div>
            <button type="submit" disabled={submitting} className="btn-primary w-full">
              {submitting && <Loader2 className="animate-spin" size={16} />}
              Sign in
            </button>
          </form>
 
          <p className="mt-6 text-center text-sm text-teal-600">
            Don't have an account? <Link to="/register" className="font-semibold text-teal-700 hover:underline">Register</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
 