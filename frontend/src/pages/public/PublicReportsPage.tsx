import { useEffect, useState } from 'react';
import { Plus, Upload, MessageSquareWarning } from 'lucide-react';
import api from '@/lib/api';
import StatusBadge from '@/components/waterpoints/StatusBadge';
import { SkeletonCard } from '@/components/ui/Skeleton';
import EmptyState from '@/components/ui/EmptyState';
import type { Complaint, WaterPoint } from '@/types';

const TYPES = ['Broken Pump', 'No Water', 'Dirty Water', 'Leakage', 'Low Pressure', 'Illegal Connection', 'Other'];

export default function PublicReportsPage() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get('/complaints', { params: { mine: true, limit: 50 } });
      setComplaints(data.data);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">My Reports</h1>
          <p className="text-sm text-teal-600">Track the status of complaints you've submitted.</p>
        </div>
        <button className="btn-primary" onClick={() => setShowForm(true)}><Plus size={16} /> Report an Issue</button>
      </div>

      <div className="space-y-3">
        {loading && (<><SkeletonCard /><SkeletonCard /></>)}
        {!loading && complaints.length === 0 && (
          <div className="card">
            <EmptyState
              icon={MessageSquareWarning}
              title="You haven't submitted any reports yet"
              message="Spotted a broken pump or a water quality issue? Use the button above to report it."
            />
          </div>
        )}
        {complaints.map((c) => (
          <div key={c.complaint_id} className="card p-5 flex items-start justify-between gap-4">
            <div>
              <p className="font-semibold text-ink">{c.reference_number} <span className="text-teal-500 font-normal">· {c.type}</span></p>
              <p className="text-sm text-teal-700 mt-1">{c.description}</p>
              {c.resolution_notes && <p className="text-sm text-teal-500 mt-1 italic">Note: {c.resolution_notes}</p>}
              <p className="text-xs text-teal-400 mt-2">Submitted {new Date(c.created_at).toLocaleDateString()}</p>
            </div>
            <StatusBadge status={c.status} />
          </div>
        ))}
      </div>

      {showForm && <ReportModal onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); load(); }} />}
    </div>
  );
}

function ReportModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [waterPoints, setWaterPoints] = useState<WaterPoint[]>([]);
  const [form, setForm] = useState({ type: TYPES[0], description: '', waterPointId: '' });
  const [files, setFiles] = useState<FileList | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.get('/water-points', { params: { limit: 100 } }).then((r) => setWaterPoints(r.data.data));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/complaints', {
        type: form.type,
        description: form.description,
        waterPointId: form.waterPointId || undefined,
      });
      if (files && files.length > 0) {
        const formData = new FormData();
        Array.from(files).forEach((f) => formData.append('images', f));
        await api.post(`/complaints/${data.data.complaint_id}/images`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      }
      onSaved();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to submit report.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="card w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
        <h2 className="font-display text-lg font-semibold text-ink mb-4">Report an Issue</h2>
        {error && <div className="mb-4 rounded-md bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Issue type</label>
            <select className="input-field" value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}>
              {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Related water point (optional)</label>
            <select className="input-field" value={form.waterPointId} onChange={(e) => setForm((f) => ({ ...f, waterPointId: e.target.value }))}>
              <option value="">Not specific to a water point</option>
              {waterPoints.map((wp) => <option key={wp.water_point_id} value={wp.water_point_id}>{wp.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Description</label>
            <textarea required rows={4} className="input-field" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
          </div>
          <div>
            <label className="flex items-center gap-2 text-sm text-teal-700 cursor-pointer">
              <Upload size={16} /> Attach photos (optional)
              <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => setFiles(e.target.files)} />
            </label>
            {files && <p className="text-xs text-teal-500 mt-1">{files.length} file(s) selected</p>}
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary">Submit Report</button>
          </div>
        </form>
      </div>
    </div>
  );
}