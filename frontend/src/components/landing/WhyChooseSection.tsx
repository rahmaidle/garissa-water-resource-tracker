import { CheckCircle2, Droplets } from 'lucide-react';

const REASONS = [
  {
    title: 'Built for local context',
    description: 'Modeled on how Garissa County water resources are actually structured — sub-county, ward, and village, not generic categories.',
  },
  {
    title: 'One system, three roles',
    description: 'Administrators, field officers, and the public each get a purpose-built view instead of a single one-size-fits-all dashboard.',
  },
  {
    title: 'Evidence, not guesswork',
    description: 'Every status change and complaint is logged, so decisions about where to invest maintenance budget are based on real history.',
  },
  {
    title: 'Fast to report, fast to resolve',
    description: 'A resident can report a broken pump in under a minute, and an officer can be assigned to it just as quickly.',
  },
];

export default function WhyChooseSection() {
  return (
    <section id="why-gwrt" className="bg-white py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-teal-600">Why GWRT</span>
            <h2 className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">
              Designed around how water actually gets managed
            </h2>
            <p className="mt-3 text-surface-500">
              Not a generic asset tracker with a map bolted on — GWRT's data model and
              workflows follow the real chain of custody: report, assign, resolve, verify.
            </p>

            <ul className="mt-8 space-y-5">
              {REASONS.map((r) => (
                <li key={r.title} className="flex gap-3">
                  <CheckCircle2 size={20} className="shrink-0 text-emerald-500 mt-0.5" />
                  <div>
                    <p className="font-semibold text-ink">{r.title}</p>
                    <p className="text-sm text-surface-500 mt-0.5">{r.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative">
            <div className="rounded-2xl bg-navy-900 p-8 text-white shadow-card">
              <Droplets size={28} className="text-teal-300" />
              <p className="mt-5 font-display text-2xl leading-snug">
                "The system a resident reports through is the same system an officer resolves through."
              </p>
              <p className="mt-4 text-sm text-white/60">
                That single thread — from complaint to resolution — is what makes GWRT
                different from a spreadsheet or a WhatsApp group.
              </p>
            </div>
            <div className="absolute -bottom-6 -right-6 hidden sm:flex h-24 w-24 items-center justify-center rounded-2xl bg-teal-500 shadow-card">
              <span className="font-display text-2xl font-semibold text-white">24/7</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
