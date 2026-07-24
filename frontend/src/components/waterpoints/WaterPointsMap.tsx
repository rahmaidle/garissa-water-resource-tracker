import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import type { WaterPoint } from '@/types';
import StatusBadge from './StatusBadge';

// Fix default marker icons under Vite bundling
// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const STATUS_COLORS: Record<string, string> = {
  Functional: '#1F7A72',
  Dry: '#D08935',
  Damaged: '#DC2626',
  'Under Maintenance': '#94A3B8',
};

function coloredIcon(color: string) {
  return L.divIcon({
    className: '',
    html: `<div style="width:16px;height:16px;border-radius:50%;background:${color};border:2px solid white;box-shadow:0 0 0 2px ${color}55"></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

export default function WaterPointsMap({ points, height = 480 }: { points: WaterPoint[]; height?: number }) {
  const center: [number, number] = points.length
    ? [Number(points[0].latitude), Number(points[0].longitude)]
    : [-0.4536, 39.6461]; // Garissa town default

  return (
    <div style={{ height }} className="rounded-xl overflow-hidden border border-teal-100">
      <MapContainer center={center} zoom={9} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {points.map((p) => (
          <Marker
            key={p.water_point_id}
            position={[Number(p.latitude), Number(p.longitude)]}
            icon={coloredIcon(STATUS_COLORS[p.status] || '#1F7A72')}
          >
            <Popup>
              <div className="text-sm space-y-1">
                <p className="font-semibold">{p.name}</p>
                <p className="text-teal-700">{p.type} · {p.ward}</p>
                <StatusBadge status={p.status} />
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
