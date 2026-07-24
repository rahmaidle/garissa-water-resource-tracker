import { MapPin, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const SUB_COUNTIES = [
  { name: 'Garissa Township', note: 'County headquarters' },
  { name: 'Balambala', note: 'Seasonal water pans' },
  { name: 'Lagdera', note: 'Pastoralist communities' },
  { name: 'Dadaab', note: 'Refugee complex region' },
  { name: 'Fafi', note: 'River-adjacent villages' },
  { name: 'Ijara', note: 'Cross-border trade routes' },
];

export default function CoverageSection() {
  return (
    <section id="coverage" className="bg-sand py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-teal-600">Coverage</span>
            <h2 className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">All six sub-counties, one system</h2>
            <p className="mt-3 max-w-xl text-surface-500">
              GWRT's data model is scoped to Garissa County's actual administrative
              structure, so reports roll up cleanly from village to ward to sub-county.
            </p>
          </div>
          <Link to="/login" className="btn-secondary shrink-0">
            View live map <ArrowRight size={16} />
          </Link>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SUB_COUNTIES.map((c) => (
            <div key={c.name} className="card-hover flex items-center gap-4 p-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700">
                <MapPin size={19} />
              </span>
              <div>
                <p className="font-semibold text-ink">{c.name}</p>
                <p className="text-xs text-surface-500 mt-0.5">{c.note}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
