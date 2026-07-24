import { Link } from 'react-router-dom';
import { Waves } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-sand px-4">
      <div className="text-center">
        <Waves className="mx-auto text-teal-400 mb-4" size={48} />
        <h1 className="font-display text-3xl font-semibold text-ink mb-2">Page not found</h1>
        <p className="text-teal-600 mb-6">The page you're looking for doesn't exist.</p>
        <Link to="/login" className="btn-primary inline-flex">Go to sign in</Link>
      </div>
    </div>
  );
}
