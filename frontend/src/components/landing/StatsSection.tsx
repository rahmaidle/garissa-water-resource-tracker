import { useEffect, useState } from 'react';
import { Droplets, MapPin, Layers, Radio } from 'lucide-react';
import api from '@/lib/api';
import AnimatedCounter from '@/components/ui/AnimatedCounter';

export default function StatsSection() {
  // The water points count is real, live data from the public listing endpoint —
  // everything else here is a fixed fact about the system's design, not a claim
  // about real-world adoption.
  const [waterPointCount, setWaterPointCount] = useState<number | null>(null);

  useEffect(() => {
    api.get('/water-points', { params: { limit: 1 } })
      .then((r) => setWaterPointCount(r.data.meta?.totalItems ?? 0))
      .catch(() => setWaterPointCount(null));
  }, []);

  const stats = [
    { icon: Droplets, value: waterPointCount, suffix: '', label: 'Water points registered', live: true },
    { icon: MapPin, value: 6, suffix: '', label: 'Sub-counties in scope' },
    { icon: Layers, value: 7, suffix: '', label: 'Water source types tracked' },
    { icon: Radio, value: 24, suffix: '/7', label: 'Reporting availability' },
  ];

  return (
    <section className="bg-sand py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="card p-6 text-center">
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-navy-50 text-navy-700">
                <s.icon size={20} />
              </span>
              <p className="mt-3 font-display text-3xl font-semibold text-ink">
                {s.value == null ? (
                  <span className="inline-block h-9 w-12 skeleton align-middle" />
                ) : (
                  <AnimatedCounter value={s.value} suffix={s.suffix} />
                )}
              </p>
              <p className="mt-1 text-xs font-medium text-surface-500">
                {s.label}
                {s.live && s.value != null && <span className="ml-1.5 badge-green">Live</span>}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
