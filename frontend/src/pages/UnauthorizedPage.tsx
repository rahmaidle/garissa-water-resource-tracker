import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-sand px-4">
      <div className="text-center">
        <ShieldAlert className="mx-auto text-clay-500 mb-4" size={48} />
        <h1 className="font-display text-2xl font-semibold text-ink mb-2">Access restricted</h1>
        <p className="text-teal-600 mb-6">You don't have permission to view this page.</p>
        <Link to="/login" className="btn-primary inline-flex">Back to sign in</Link>
      </div>
    </div>
  );
}
