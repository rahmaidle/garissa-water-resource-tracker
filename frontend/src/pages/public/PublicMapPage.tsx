import { useEffect, useState } from 'react';
import api from '@/lib/api';
import type { WaterPoint } from '@/types';
import WaterPointsMap from '@/components/waterpoints/WaterPointsMap';

export default function PublicMapPage() {
  const [points, setPoints] = useState<WaterPoint[]>([]);

  useEffect(() => {
    api.get('/water-points', { params: { limit: 100 } }).then((r) => setPoints(r.data.data));
  }, []);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">Water Points Map</h1>
        <p className="text-sm text-teal-600">Green markers are functional, amber are dry, red are damaged.</p>
      </div>
      <WaterPointsMap points={points} height={560} />
    </div>
  );
}
