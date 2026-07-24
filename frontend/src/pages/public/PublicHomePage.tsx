import { useEffect, useState } from 'react';
import { Search, MapPin } from 'lucide-react';
import api from '@/lib/api';
import StatusBadge from '@/components/waterpoints/StatusBadge';
import type { WaterPoint } from '@/types';

export default function PublicHomePage() {
  const [points, setPoints] = useState<WaterPoint[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get('/water-points', { params: { search: search || undefined, status: 'Functional', limit: 20 } });
      setPoints(data.data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);
  useEffect(() => {
    const t = setTimeout(load, 400);
    return () => clearTimeout(t);
  }, [search]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">Find Water Points</h1>
        <p className="text-sm text-teal-600">Search functional water sources near you in Garissa County.</p>
      </div>

      <div className="relative">
        <Search size={16} className="absolute left-3 top-3.5 text-teal-400" />
        <input className="input-field pl-9" placeholder="Search by name, ward, or village..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {loading && <p className="text-sm text-teal-500">Searching...</p>}
        {!loading && points.length === 0 && <p className="text-sm text-teal-500">No water points found matching your search.</p>}
        {points.map((p) => (
          <div key={p.water_point_id} className="card p-5 space-y-2">
            <div className="flex items-start justify-between">
              <h3 className="font-semibold text-ink">{p.name}</h3>
              <StatusBadge status={p.status} />
            </div>
            <p className="flex items-center gap-1 text-sm text-teal-600"><MapPin size={14} /> {p.ward}, {p.sub_county}</p>
            <p className="text-sm text-teal-700">{p.type} · {p.current_availability || 'Availability unknown'}</p>
            {p.water_level_percent != null && (
              <div className="h-2 rounded-full bg-teal-50 overflow-hidden">
                <div className="h-full bg-teal-500" style={{ width: `${p.water_level_percent}%` }} />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
