import { Link } from 'react-router-dom';
import { ArrowRight, PlayCircle, Droplets, TrendingUp, ShieldCheck } from 'lucide-react';

export default function HeroSection() {
  return (
    <section id="top" className="relative overflow-hidden bg-navy-900">
      {/* Decorative radial glow, pure CSS — no external assets */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 right-0 h-[32rem] w-[32rem] rounded-full bg-teal-500/20 blur-3xl" />
        <div className="absolute -bottom-40 -left-20 h-[28rem] w-[28rem] rounded-full bg-navy-500/30 blur-3xl" />
      </div>

      <div className="relative mx-auto grid max-w-7xl gap-12 px-4 pb-24 pt-16 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8 lg:pb-32 lg:pt-24">
        <div className="animate-fade-in-up">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-teal-200">
            <Droplets size={14} /> Garissa County Water Resource Tracker
          </span>
          <h1 className="mt-6 font-display text-4xl font-semibold leading-tight text-white sm:text-5xl">
            Real-time visibility into every water point in Garissa County.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-white/70">
            GWRT gives county administrators, field officers, and residents one shared
            view of water availability, faults, and maintenance — so shortages get
            spotted and fixed faster, not discovered by word of mouth.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link to="/register" className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-navy-900 shadow-soft transition hover:bg-teal-50">
              Get Started <ArrowRight size={16} />
            </Link>
            <Link to="/login" className="inline-flex items-center gap-2 rounded-lg border border-white/20 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10">
              <PlayCircle size={16} /> Sign In
            </Link>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-white/60">
            <span className="flex items-center gap-1.5"><ShieldCheck size={15} className="text-teal-300" /> Role-based access control</span>
            <span className="flex items-center gap-1.5"><TrendingUp size={15} className="text-teal-300" /> Live status &amp; analytics</span>
          </div>
        </div>

        {/* Decorative dashboard preview card — illustrative, not a live screenshot */}
        <div className="relative hidden lg:block animate-fade-in-up" style={{ animationDelay: '120ms' }}>
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 shadow-popover backdrop-blur-sm">
            <div className="rounded-xl bg-white p-5 shadow-card">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-ink">Water Points Overview</p>
                <span className="badge-green">Live</span>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3">
                {[
                  { label: 'Functional', value: '84%', tone: 'bg-emerald-500' },
                  { label: 'Dry', value: '9%', tone: 'bg-clay-400' },
                  { label: 'Damaged', value: '7%', tone: 'bg-red-400' },
                ].map((s) => (
                  <div key={s.label} className="rounded-lg bg-surface-100 p-3">
                    <span className={`inline-block h-2 w-2 rounded-full ${s.tone}`} />
                    <p className="mt-2 text-lg font-semibold text-ink">{s.value}</p>
                    <p className="text-[11px] text-surface-500">{s.label}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-end gap-1.5 h-16">
                {[40, 65, 50, 80, 60, 90, 70].map((h, i) => (
                  <div key={i} className="flex-1 rounded-sm bg-navy-600/80" style={{ height: `${h}%` }} />
                ))}
              </div>
            </div>
            <div className="mt-3 flex items-center gap-3 rounded-xl bg-white p-4 shadow-card">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700">
                <Droplets size={16} />
              </span>
              <div>
                <p className="text-xs font-semibold text-ink">Waberi Borehole 1</p>
                <p className="text-[11px] text-surface-500">Status updated 2 minutes ago</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Wave divider into the white/light-gray content below */}
      <svg viewBox="0 0 1440 96" className="relative block w-full text-sand" preserveAspectRatio="none" aria-hidden="true">
        <path fill="currentColor" d="M0,64 C240,96 480,32 720,32 C960,32 1200,96 1440,64 L1440,96 L0,96 Z" />
      </svg>
    </section>
  );
}
