import { useEffect, useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import api from '@/lib/api';
import type { WaterPoint } from '@/types';

const TYPES = ['Borehole', 'Well', 'Dam', 'River', 'Pipeline', 'Water Kiosk', 'Water Pan'];
const STATUSES = ['Functional', 'Dry', 'Damaged', 'Under Maintenance'];

interface Officer {
  user_id: string;
  full_name: string;
}

export default function WaterPointModal({
  waterPoint, onClose, onSaved,
}: {
  waterPoint: WaterPoint | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEdit = !!waterPoint;
  const [form, setForm] = useState({
    name: waterPoint?.name || '',
    subCounty: waterPoint?.sub_county || '',
    ward: waterPoint?.ward || '',
    village: waterPoint?.village || '',
    latitude: waterPoint?.latitude?.toString() || '',
    longitude: waterPoint?.longitude?.toString() || '',
    type: waterPoint?.type || 'Borehole',
    status: waterPoint?.status || 'Functional',
    waterLevelPercent: waterPoint?.water_level_percent?.toString() || '',
    capacityLiters: waterPoint?.capacity_liters?.toString() || '',
    owner: waterPoint?.owner || '',
    description: waterPoint?.description || '',
    assignedOfficerId: waterPoint?.officer_id || '',
  });
  const [officers, setOfficers] = useState<Officer[]>([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.get('/users', { params: { role: 'field_officer', status: 'active', limit: 100 } })
      .then((r) => setOfficers(r.data.data));
  }, []);

  function update<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const payload = {
      ...form,
      latitude: parseFloat(form.latitude),
      longitude: parseFloat(form.longitude),
      waterLevelPercent: form.waterLevelPercent ? parseInt(form.waterLevelPercent, 10) : null,
      capacityLiters: form.capacityLiters ? parseFloat(form.capacityLiters) : null,
      assignedOfficerId: form.assignedOfficerId || null,
    };
    try {
      if (isEdit) {
        await api.put(`/water-points/${waterPoint!.water_point_id}`, payload);
      } else {
        await api.post('/water-points', payload);
      }
      onSaved();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save water point.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="card w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-semibold text-ink">{isEdit ? 'Edit Water Point' : 'Add Water Point'}</h2>
          <button onClick={onClose} className="text-teal-500 hover:text-teal-700"><X size={20} /></button>
        </div>

        {error && <div className="mb-4 rounded-md bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</div>}

        <form onSubmit={handleSubmit} className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-ink mb-1">Name</label>
            <input required className="input-field" value={form.name} onChange={(e) => update('name', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Sub-county</label>
            <input required className="input-field" value={form.subCounty} onChange={(e) => update('subCounty', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Ward</label>
            <input required className="input-field" value={form.ward} onChange={(e) => update('ward', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Village</label>
            <input className="input-field" value={form.village} onChange={(e) => update('village', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Owner</label>
            <input className="input-field" value={form.owner} onChange={(e) => update('owner', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Latitude</label>
            <input required type="number" step="any" className="input-field" value={form.latitude} onChange={(e) => update('latitude', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Longitude</label>
            <input required type="number" step="any" className="input-field" value={form.longitude} onChange={(e) => update('longitude', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Type</label>
            <select className="input-field" value={form.type} onChange={(e) => update('type', e.target.value)}>
              {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Status</label>
            <select className="input-field" value={form.status} onChange={(e) => update('status', e.target.value)}>
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Water Level (%)</label>
            <input type="number" min={0} max={100} className="input-field" value={form.waterLevelPercent} onChange={(e) => update('waterLevelPercent', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Capacity (liters)</label>
            <input type="number" className="input-field" value={form.capacityLiters} onChange={(e) => update('capacityLiters', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Officer</label>
            <select
              className="input-field"
              value={form.assignedOfficerId}
              onChange={(e) => update('assignedOfficerId', e.target.value)}
            >
              <option value="">Unassigned</option>
              {officers.map((o) => (
                <option key={o.user_id} value={o.user_id}>{o.full_name}</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-ink mb-1">Description</label>
            <textarea rows={3} className="input-field" value={form.description} onChange={(e) => update('description', e.target.value)} />
          </div>

          <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting && <Loader2 className="animate-spin" size={16} />}
              {isEdit ? 'Save Changes' : 'Create Water Point'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}