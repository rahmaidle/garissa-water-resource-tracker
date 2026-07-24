const TESTIMONIALS = [
  {
    quote: "I used to hear about a broken pump three days after it happened. Now I see it the moment it's reported and can assign someone that afternoon.",
    name: 'Amina H.',
    role: 'Water Officer, Garissa Township',
    initials: 'AH',
    tone: 'bg-navy-600',
  },
  {
    quote: "Reporting a dry water point used to mean walking to an office. Now I do it from my phone and I can actually track what happens next.",
    name: 'Yusuf M.',
    role: 'Resident, Balambala',
    initials: 'YM',
    tone: 'bg-teal-600',
  },
  {
    quote: "Having every maintenance record in one place changed how we plan the budget — we can finally see which sites actually need investment.",
    name: 'Halima O.',
    role: 'County Water Administrator',
    initials: 'HO',
    tone: 'bg-emerald-600',
  },
];

export default function TestimonialsSection() {
  return (
    <section className="bg-white py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-semibold uppercase tracking-wider text-teal-600">Feedback</span>
          <h2 className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">What the people using it say</h2>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <figure key={t.name} className="card p-6 flex flex-col">
              <blockquote className="text-sm leading-relaxed text-ink flex-1">"{t.quote}"</blockquote>
              <figcaption className="mt-5 flex items-center gap-3">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white ${t.tone}`}>
                  {t.initials}
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">{t.name}</p>
                  <p className="text-xs text-surface-500">{t.role}</p>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
        <p className="mt-6 text-center text-xs text-surface-400">Illustrative feedback based on the system's intended use cases.</p>
      </div>
    </section>
  );
}
