import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, MapPin, Droplets, User, Package, Pencil, ImageOff } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import api from '@/lib/api';
import StatusBadge from '@/components/waterpoints/StatusBadge';
import WaterPointModal from '@/components/waterpoints/WaterPointModal';
import type { WaterPoint, WaterPointHistory } from '@/types';

export default function WaterPointDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [point, setPoint] = useState<WaterPoint | null>(null);
  const [history, setHistory] = useState<WaterPointHistory | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  async function load() {
    if (!id) return;
    setLoading(true);
    setNotFound(false);
    try {
      const [pointRes, historyRes] = await Promise.all([
        api.get(`/water-points/${id}`),
        api.get(`/water-points/${id}/history`),
      ]);
      setPoint(pointRes.data.data);
      setHistory(historyRes.data.data);
    } catch (err: any) {
      if (err.response?.status === 404) setNotFound(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [id]);

  if (loading) {
    return <p className="text-sm text-teal-500">Loading water point...</p>;
  }

  if (notFound || !point) {
    return (
      <div className="space-y-4">
        <BackLink />
        <p className="text-sm text-teal-500">This water point could not be found. It may have been deleted.</p>
      </div>
    );
  }

  // Chart wants oldest-to-newest, but the API returns newest-first for the timeline list.
  const levelChartData = [...history!.waterLevelHistory]
    .reverse()
    .map((h) => ({ date: new Date(h.changedAt).toLocaleDateString(), level: h.to }));
  if (point.water_level_percent != null) {
    levelChartData.push({ date: 'Now', level: point.water_level_percent });
  }

  return (
    <div className="space-y-6">
      <BackLink />

      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-display text-2xl font-semibold text-ink">{point.name}</h1>
            <StatusBadge status={point.status} />
          </div>
          <p className="flex items-center gap-1 text-sm text-teal-600 mt-1">
            <MapPin size={14} /> {point.village ? `${point.village}, ` : ''}{point.ward}, {point.sub_county}
          </p>
        </div>
        <button className="btn-secondary" onClick={() => setEditOpen(true)}>
          <Pencil size={16} /> Edit
        </button>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        {/* Overview */}
        <div className="card p-5 space-y-4 lg:col-span-1">
          <h2 className="font-semibold text-ink text-sm">Overview</h2>
          <dl className="space-y-3 text-sm">
            <InfoRow icon={Droplets} label="Type" value={point.type} />
            <InfoRow icon={Package} label="Capacity" value={point.capacity_liters ? `${Number(point.capacity_liters).toLocaleString()} L` : '—'} />
            <InfoRow icon={User} label="Owner" value={point.owner || '—'} />
            <InfoRow icon={User} label="Assigned Officer" value={point.officer_name || 'Unassigned'} />
          </dl>

          {point.water_level_percent != null && (
            <div>
              <div className="flex justify-between text-xs text-teal-600 mb-1">
                <span>Current Water Level</span>
                <span className="font-semibold">{point.water_level_percent}%</span>
              </div>
              <div className="h-2 rounded-full bg-teal-50 overflow-hidden">
                <div className="h-full bg-teal-500" style={{ width: `${point.water_level_percent}%` }} />
              </div>
            </div>
          )}

          {point.description && (
            <div>
              <p className="text-xs font-medium text-teal-500 mb-1">Description</p>
              <p className="text-sm text-ink">{point.description}</p>
            </div>
          )}
        </div>

        {/* Images */}
        <div className="card p-5 lg:col-span-2">
          <h2 className="font-semibold text-ink text-sm mb-3">Site Photos</h2>
          {point.images.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-teal-400 py-10">
              <ImageOff size={28} />
              <p className="text-sm mt-2">No photos uploaded yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {point.images.map((img) => (
                <a key={img.imageId} href={img.url} target="_blank" rel="noreferrer">
                  <img src={img.url} className="h-28 w-full object-cover rounded-lg border border-teal-100" />
                </a>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Water level history chart */}
      {levelChartData.length > 1 && (
        <div className="card p-5">
          <h2 className="font-semibold text-ink text-sm mb-4">Water Level History</h2>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={levelChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EAF5F4" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} unit="%" />
              <Tooltip />
              <Line type="monotone" dataKey="level" stroke="#1F7A72" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-4">
        {/* Status history timeline */}
        <div className="card p-5">
          <h2 className="font-semibold text-ink text-sm mb-4">Status History</h2>
          {history!.statusHistory.length === 0 ? (
            <p className="text-sm text-teal-500">No status changes recorded yet.</p>
          ) : (
            <ol className="space-y-4">
              {history!.statusHistory.map((h, i) => (
                <li key={i} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <span className="h-2.5 w-2.5 rounded-full bg-teal-500 mt-1.5" />
                    {i < history!.statusHistory.length - 1 && <span className="w-px flex-1 bg-teal-100" />}
                  </div>
                  <div className="pb-1">
                    <p className="text-sm text-ink">
                      {h.from ? <><StatusBadge status={h.from} /> <span className="text-teal-400 mx-1">→</span></> : null}
                      <StatusBadge status={h.to} />
                    </p>
                    <p className="text-xs text-teal-400 mt-1">
                      {h.changedBy || 'System'} · {new Date(h.changedAt).toLocaleString()}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>

        {/* Field reports submitted by officers */}
        <div className="card p-5">
          <h2 className="font-semibold text-ink text-sm mb-4">Field Reports</h2>
          {history!.reportsHistory.length === 0 ? (
            <p className="text-sm text-teal-500">No field reports submitted yet.</p>
          ) : (
            <ol className="space-y-4 max-h-72 overflow-y-auto pr-1">
              {history!.reportsHistory.map((r, i) => (
                <li key={i} className="border-b border-teal-50 last:border-0 pb-3 last:pb-0">
                  <p className="text-sm text-ink whitespace-pre-wrap">{r.notes}</p>
                  <p className="text-xs text-teal-400 mt-1">
                    {r.reportedBy || 'Field officer'} · {new Date(r.reportedAt).toLocaleString()}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </div>

        {/* Maintenance history */}
        <div className="card p-5">
          <h2 className="font-semibold text-ink text-sm mb-4">Maintenance History</h2>
          {history!.maintenanceHistory.length === 0 ? (
            <p className="text-sm text-teal-500">No maintenance recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {history!.maintenanceHistory.map((m) => (
                <div key={m.maintenance_id} className="border-b border-teal-50 last:border-0 pb-3 last:pb-0">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-ink">{m.description}</p>
                    <StatusBadge status={m.status} />
                  </div>
                  <p className="text-xs text-teal-500 mt-1">
                    {m.performed_by_name || 'Unassigned'}
                    {m.cost ? ` · KES ${Number(m.cost).toLocaleString()}` : ''}
                    {m.completed_date ? ` · Completed ${new Date(m.completed_date).toLocaleDateString()}` : ''}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {editOpen && (
        <WaterPointModal
          waterPoint={point}
          onClose={() => setEditOpen(false)}
          onSaved={() => { setEditOpen(false); load(); }}
        />
      )}
    </div>
  );
}

function InfoRow({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2">
      <Icon size={15} className="text-teal-400 mt-0.5 shrink-0" />
      <div>
        <p className="text-xs text-teal-500">{label}</p>
        <p className="text-ink">{value}</p>
      </div>
    </div>
  );
}

function BackLink() {
  return (
    <Link to="/admin/water-points" className="inline-flex items-center gap-1 text-sm text-teal-600 hover:text-teal-800">
      <ArrowLeft size={16} /> Back to Water Points
    </Link>
  );
}