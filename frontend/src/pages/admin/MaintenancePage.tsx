import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import api from '@/lib/api';
import StatusBadge from '@/components/waterpoints/StatusBadge';
 
interface MaintenanceRecord {
  maintenance_id: string;
  status: string;
  description: string;
  cost: number | null;
  scheduled_date: string | null;
  completed_date: string | null;
  water_point_name: string;
  performed_by_id: string | null;
  performed_by_name: string | null;
  created_at: string;
}
 
export default function MaintenancePage() {
  const [records, setRecords] = useState<MaintenanceRecord[]>([]);
  const [officers, setOfficers] = useState<{ user_id: string; full_name: string }[]>([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
 
  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get('/maintenance', { params: { status: status || undefined, limit: 20 } });
      setRecords(data.data);
    } finally {
      setLoading(false);
    }
  }
 
  useEffect(() => { load(); }, [status]);
 
  useEffect(() => {
    api.get('/users', { params: { role: 'field_officer', status: 'active', limit: 100 } })
      .then((r) => setOfficers(r.data.data));
  }, []);
 
  async function updateStatus(id: string, newStatus: string) {
    await api.patch(`/maintenance/${id}`, { status: newStatus, completedDate: newStatus === 'Completed' ? new Date().toISOString().slice(0, 10) : undefined });
    load();
  }
 
  async function assignOfficer(id: string, officerId: string) {
    if (!officerId) return;
    await api.patch(`/maintenance/${id}`, { performedBy: officerId });
    load();
  }
 
  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">Maintenance</h1>
          <p className="text-sm text-teal-600">Track scheduled and completed maintenance work.</p>
        </div>
        <button className="btn-primary" onClick={() => setShowForm(true)}><Plus size={16} /> New Record</button>
      </div>
 
      <div className="card p-4">
        <select className="input-field sm:w-56" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {['Scheduled', 'In Progress', 'Completed', 'Cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
 
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-teal-100 text-left text-teal-600">
              <th className="px-4 py-3 font-medium">Water Point</th>
              <th className="px-4 py-3 font-medium">Description</th>
              <th className="px-4 py-3 font-medium">Cost</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Performed By</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-8 text-center text-teal-500">Loading...</td></tr>}
            {!loading && records.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-teal-500">No maintenance records found.</td></tr>}
            {records.map((r) => (
              <tr key={r.maintenance_id} className="border-b border-teal-50 last:border-0">
                <td className="px-4 py-3 font-medium text-ink">{r.water_point_name}</td>
                <td className="px-4 py-3 text-teal-700 max-w-xs truncate">{r.description}</td>
                <td className="px-4 py-3 text-teal-700">{r.cost ? `KES ${Number(r.cost).toLocaleString()}` : '—'}</td>
                <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                <td className="px-4 py-3">
                  <select
                    className="text-xs rounded-md border border-teal-100 px-2 py-1 max-w-[160px]"
                    value={r.performed_by_id || ''}
                    onChange={(e) => assignOfficer(r.maintenance_id, e.target.value)}
                  >
                    <option value="" disabled>{r.performed_by_name || 'Unassigned'}</option>
                    {officers.map((o) => <option key={o.user_id} value={o.user_id}>{o.full_name}</option>)}
                  </select>
                </td>
                <td className="px-4 py-3 text-right">
                  <select
                    className="text-xs rounded-md border border-teal-100 px-2 py-1"
                    value={r.status}
                    onChange={(e) => updateStatus(r.maintenance_id, e.target.value)}
                  >
                    {['Scheduled', 'In Progress', 'Completed', 'Cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
 
      {showForm && <NewMaintenanceModal onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); load(); }} />}
    </div>
  );
}
 
function NewMaintenanceModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [waterPoints, setWaterPoints] = useState<{ water_point_id: string; name: string }[]>([]);
  const [form, setForm] = useState({ waterPointId: '', description: '', cost: '', scheduledDate: '' });
  const [error, setError] = useState('');
 
  useEffect(() => {
    api.get('/water-points', { params: { limit: 100 } }).then((r) => setWaterPoints(r.data.data));
  }, []);
 
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/maintenance', {
        waterPointId: form.waterPointId,
        description: form.description,
        cost: form.cost ? Number(form.cost) : undefined,
        scheduledDate: form.scheduledDate || undefined,
      });
      onSaved();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create record.');
    }
  }
 
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="card w-full max-w-md p-6">
        <h2 className="font-display text-lg font-semibold text-ink mb-4">New Maintenance Record</h2>
        {error && <div className="mb-4 rounded-md bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Water Point</label>
            <select required className="input-field" value={form.waterPointId} onChange={(e) => setForm((f) => ({ ...f, waterPointId: e.target.value }))}>
              <option value="">Select...</option>
              {waterPoints.map((wp) => <option key={wp.water_point_id} value={wp.water_point_id}>{wp.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Description</label>
            <textarea required rows={3} className="input-field" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Estimated Cost (KES)</label>
            <input type="number" className="input-field" value={form.cost} onChange={(e) => setForm((f) => ({ ...f, cost: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Scheduled Date</label>
            <input type="date" className="input-field" value={form.scheduledDate} onChange={(e) => setForm((f) => ({ ...f, scheduledDate: e.target.value }))} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary">Create</button>
          </div>
        </form>
      </div>
    </div>
  );
}
 