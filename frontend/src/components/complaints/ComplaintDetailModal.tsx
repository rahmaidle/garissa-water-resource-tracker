import { useEffect, useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import api from '@/lib/api';
import StatusBadge from '@/components/waterpoints/StatusBadge';
import type { Complaint } from '@/types';
import { useAuth } from '@/context/AuthContext';

const STATUSES = ['Pending', 'In Progress', 'Resolved', 'Rejected'];

interface Officer {
  user_id: string;
  full_name: string;
}

export default function ComplaintDetailModal({
  complaint, onClose, onUpdated,
}: {
  complaint: Complaint;
  onClose: () => void;
  onUpdated: () => void;
}) {
  const { user } = useAuth();
  const [officers, setOfficers] = useState<Officer[]>([]);
  const [officerId, setOfficerId] = useState('');
  const [status, setStatus] = useState(complaint.status);
  const [resolutionNotes, setResolutionNotes] = useState(complaint.resolution_notes || '');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user?.role === 'admin') {
      api.get('/users', { params: { role: 'field_officer', status: 'active', limit: 100 } })
        .then((r) => setOfficers(r.data.data));
    }
  }, [user]);

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault();
    if (!officerId) return;
    setSubmitting(true);
    setError('');
    try {
      await api.patch(`/complaints/${complaint.complaint_id}/assign`, { officerId });
      onUpdated();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to assign officer.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusUpdate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await api.patch(`/complaints/${complaint.complaint_id}/status`, { status, resolutionNotes });
      onUpdated();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update status.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-ink">{complaint.reference_number}</h2>
            <StatusBadge status={complaint.status} />
          </div>
          <button onClick={onClose} className="text-teal-500 hover:text-teal-700"><X size={20} /></button>
        </div>

        {error && <div className="mb-4 rounded-md bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</div>}

        <div className="space-y-1 mb-5 text-sm">
          <p><span className="text-teal-500">Type:</span> <span className="text-ink">{complaint.type}</span></p>
          <p><span className="text-teal-500">Reporter:</span> <span className="text-ink">{complaint.reporter_name}</span></p>
          <p><span className="text-teal-500">Water point:</span> <span className="text-ink">{complaint.water_point_name || '—'}</span></p>
          <p className="text-teal-500">Description:</p>
          <p className="text-ink bg-teal-50/50 rounded-md p-2">{complaint.description}</p>
        </div>

        {officers.length > 0 && (
          <form onSubmit={handleAssign} className="mb-5 space-y-2 border-t border-teal-50 pt-4">
            <label className="block text-sm font-medium text-ink">Assign to field officer</label>
            <div className="flex gap-2">
              <select className="input-field" value={officerId} onChange={(e) => setOfficerId(e.target.value)}>
                <option value="">Select officer...</option>
                {officers.map((o) => <option key={o.user_id} value={o.user_id}>{o.full_name}</option>)}
              </select>
              <button type="submit" disabled={submitting || !officerId} className="btn-secondary whitespace-nowrap">Assign</button>
            </div>
          </form>
        )}

        <form onSubmit={handleStatusUpdate} className="space-y-3 border-t border-teal-50 pt-4">
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Update status</label>
            <select className="input-field" value={status} onChange={(e) => setStatus(e.target.value as any)}>
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Resolution notes</label>
            <textarea rows={3} className="input-field" value={resolutionNotes} onChange={(e) => setResolutionNotes(e.target.value)} />
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" className="btn-secondary" onClick={onClose}>Close</button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting && <Loader2 className="animate-spin" size={16} />}
              Save Update
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
