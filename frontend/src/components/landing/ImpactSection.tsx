import { Clock, FileCheck2, Users2, Gauge } from 'lucide-react';
import AnimatedCounter from '@/components/ui/AnimatedCounter';

const GOALS = [
  { icon: Clock, value: 70, suffix: '%', label: 'Faster fault reporting vs. word-of-mouth', },
  { icon: FileCheck2, value: 100, suffix: '%', label: 'Complaints logged with a traceable reference' },
  { icon: Users2, value: 3, suffix: '', label: 'Purpose-built roles, one shared dataset' },
  { icon: Gauge, value: 1, suffix: ' min', label: 'Typical time to submit a report' },
];

export default function ImpactSection() {
  return (
    <section id="impact" className="relative overflow-hidden bg-navy-900 py-20">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-0 left-1/4 h-72 w-72 rounded-full bg-teal-500/10 blur-3xl" />
      </div>
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-semibold uppercase tracking-wider text-teal-300">Project Goals</span>
          <h2 className="mt-2 font-display text-3xl font-semibold text-white sm:text-4xl">What GWRT is designed to change</h2>
          <p className="mt-3 text-white/60">
            These are the outcomes the platform is architected to enable — a direct
            report-to-resolution pipeline instead of informal, undocumented fixes.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {GOALS.map((g) => (
            <div key={g.label} className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-center backdrop-blur-sm">
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-teal-300">
                <g.icon size={20} />
              </span>
              <p className="mt-3 font-display text-3xl font-semibold text-white">
                <AnimatedCounter value={g.value} suffix={g.suffix} />
              </p>
              <p className="mt-1.5 text-xs text-white/60">{g.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
