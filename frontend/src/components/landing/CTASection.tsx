import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function CTASection() {
  return (
    <section className="bg-sand pb-20">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-gradient-to-br from-navy-800 to-teal-700 px-8 py-12 text-center shadow-card sm:px-16">
          <h2 className="font-display text-2xl font-semibold text-white sm:text-3xl">
            Ready to see it running on real data?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-white/70">
            Create an account to explore the dashboard, or sign in with a demo account
            to see the admin, field officer, and public views side by side.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-4">
            <Link to="/register" className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-navy-900 shadow-soft transition hover:bg-teal-50">
              Get Started <ArrowRight size={16} />
            </Link>
            <Link to="/login" className="inline-flex items-center gap-2 rounded-lg border border-white/30 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10">
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
