import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Waves, CheckCircle2, XCircle } from 'lucide-react';
import api from '@/lib/api';

export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const token = params.get('token');
    if (!token) { setStatus('error'); setMessage('No verification token provided.'); return; }
    api.get('/auth/verify-email', { params: { token } })
      .then((r) => { setStatus('success'); setMessage(r.data.message); })
      .catch((err) => { setStatus('error'); setMessage(err.response?.data?.message || 'Verification failed.'); });
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-sand px-4">
      <div className="text-center max-w-md">
        <Waves className="mx-auto text-teal-600 mb-4" size={32} />
        {status === 'loading' && <p className="text-teal-600">Verifying your email...</p>}
        {status === 'success' && (
          <>
            <CheckCircle2 className="mx-auto text-teal-600 mb-3" size={40} />
            <p className="text-ink font-medium mb-4">{message}</p>
          </>
        )}
        {status === 'error' && (
          <>
            <XCircle className="mx-auto text-red-500 mb-3" size={40} />
            <p className="text-ink font-medium mb-4">{message}</p>
          </>
        )}
        <Link to="/login" className="btn-primary inline-flex">Go to sign in</Link>
      </div>
    </div>
  );
}
