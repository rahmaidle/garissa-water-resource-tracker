import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Trash2, Pencil, Eye } from 'lucide-react';
import api from '@/lib/api';
import StatusBadge from '@/components/waterpoints/StatusBadge';
import type { WaterPoint } from '@/types';
import WaterPointModal from '@/components/waterpoints/WaterPointModal';
import { SkeletonTableRows } from '@/components/ui/Skeleton';
import { useToast } from '@/context/ToastContext';
import { useConfirm } from '@/context/ConfirmContext';

const TYPES = ['Borehole', 'Well', 'Dam', 'River', 'Pipeline', 'Water Kiosk', 'Water Pan'];
const STATUSES = ['Functional', 'Dry', 'Damaged', 'Under Maintenance'];

export default function WaterPointsPage() {
  const toast = useToast();
  const confirm = useConfirm();
  const [points, setPoints] = useState<WaterPoint[]>([]);
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<WaterPoint | null>(null);

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get('/water-points', {
        params: { search: search || undefined, type: type || undefined, status: status || undefined, page, limit: 10 },
      });
      setPoints(data.data);
      setTotalPages(data.meta.totalPages);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [page, type, status]);
  useEffect(() => {
    const t = setTimeout(() => { setPage(1); load(); }, 400);
    return () => clearTimeout(t);
  }, [search]);

  async function handleDelete(id: string, name: string) {
    const confirmed = await confirm({
      title: 'Delete this water point?',
      message: `"${name}" and its history will be permanently removed. This cannot be undone.`,
      confirmLabel: 'Delete',
      danger: true,
    });
    if (!confirmed) return;

    try {
      await api.delete(`/water-points/${id}`);
      toast.success('Water point deleted', `"${name}" has been removed.`);
      load();
    } catch (err: any) {
      toast.error('Failed to delete water point', err.response?.data?.message);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">Water Points</h1>
          <p className="text-sm text-teal-600">Manage boreholes, wells, dams, and other water sources.</p>
        </div>
        <button className="btn-primary" onClick={() => { setEditing(null); setModalOpen(true); }}>
          <Plus size={16} /> Add Water Point
        </button>
      </div>

      <div className="card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-3 text-teal-400" />
          <input className="input-field pl-9" placeholder="Search by name, ward, or village..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="input-field sm:w-48" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">All types</option>
          {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="input-field sm:w-48" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-teal-100 text-left text-teal-600">
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Location</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Water Level</th>
              <th className="px-4 py-3 font-medium">Officer</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && <SkeletonTableRows rows={5} columns={7} />}
            {!loading && points.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-teal-500">No water points found.</td></tr>
            )}
            {points.map((p) => (
              <tr key={p.water_point_id} className="border-b border-teal-50 last:border-0 hover:bg-teal-50/40">
                <td className="px-4 py-3 font-medium text-ink">
                  <Link to={`/admin/water-points/${p.water_point_id}`} className="hover:text-teal-700 hover:underline">
                    {p.name}
                  </Link>
                </td>
                <td className="px-4 py-3 text-teal-700">{p.ward}, {p.sub_county}</td>
                <td className="px-4 py-3 text-teal-700">{p.type}</td>
                <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                <td className="px-4 py-3 text-teal-700">{p.water_level_percent != null ? `${p.water_level_percent}%` : '—'}</td>
                <td className="px-4 py-3 text-teal-700">{p.officer_name || '—'}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <Link to={`/admin/water-points/${p.water_point_id}`} className="text-teal-500 hover:text-teal-700">
                      <Eye size={16} />
                    </Link>
                    <button className="text-teal-600 hover:text-teal-800" onClick={() => { setEditing(p); setModalOpen(true); }}>
                      <Pencil size={16} />
                    </button>
                    <button className="text-red-500 hover:text-red-700" onClick={() => handleDelete(p.water_point_id, p.name)}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              onClick={() => setPage(p)}
              className={`h-8 w-8 rounded-md text-sm ${p === page ? 'bg-teal-600 text-white' : 'bg-white border border-teal-100 text-teal-700'}`}
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {modalOpen && (
        <WaterPointModal
          waterPoint={editing}
          onClose={() => setModalOpen(false)}
          onSaved={() => { setModalOpen(false); load(); }}
        />
      )}
    </div>
  );
}
