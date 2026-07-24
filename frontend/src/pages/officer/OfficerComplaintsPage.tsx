import { useEffect, useState } from 'react';
import api from '@/lib/api';
import StatusBadge from '@/components/waterpoints/StatusBadge';
import type { Complaint } from '@/types';

export default function OfficerComplaintsPage() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [selected, setSelected] = useState<Complaint | null>(null);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get('/complaints', { params: { limit: 50 } });
      setComplaints(data.data);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, []);

  async function updateStatus(status: string) {
    if (!selected) return;
    await api.patch(`/complaints/${selected.complaint_id}/status`, { status, resolutionNotes: notes || undefined });
    setSelected(null);
    setNotes('');
    load();
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">My Assigned Complaints</h1>
        <p className="text-sm text-teal-600">Investigate and resolve complaints assigned to you.</p>
      </div>

      {loading && (
        <div className="card px-4 py-8 text-center text-teal-500 text-sm">Loading...</div>
      )}

      {!loading && complaints.length === 0 && (
        <div className="card px-4 py-8 text-center text-teal-500 text-sm">No complaints assigned to you.</div>
      )}

      {!loading && complaints.length > 0 && (
        <>
          {/* Mobile: stacked cards */}
          <div className="space-y-3 sm:hidden">
            {complaints.map((c) => (
              <div key={c.complaint_id} className="card p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-ink leading-snug">{c.reference_number}</p>
                    <p className="text-xs text-teal-500">{c.type}</p>
                  </div>
                  <StatusBadge status={c.status} />
                </div>
                <p className="text-sm text-teal-700">{c.description}</p>
                <button
                  className="btn-primary w-full"
                  onClick={() => { setSelected(c); setNotes(c.resolution_notes || ''); }}
                >
                  Update
                </button>
              </div>
            ))}
          </div>

          {/* Desktop / tablet: table */}
          <div className="card overflow-x-auto hidden sm:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-teal-100 text-left text-teal-600">
                  <th className="px-4 py-3 font-medium">Reference</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Description</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {complaints.map((c) => (
                  <tr key={c.complaint_id} className="border-b border-teal-50 last:border-0">
                    <td className="px-4 py-3 font-medium text-ink">{c.reference_number}</td>
                    <td className="px-4 py-3 text-teal-700">{c.type}</td>
                    <td className="px-4 py-3 text-teal-700 max-w-xs truncate">{c.description}</td>
                    <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                    <td className="px-4 py-3">
                      <button className="text-teal-600 font-medium hover:underline" onClick={() => { setSelected(c); setNotes(c.resolution_notes || ''); }}>
                        Update
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="card w-full max-w-md p-6">
            <h2 className="font-display text-lg font-semibold text-ink mb-4">{selected.reference_number}</h2>
            <p className="text-sm text-teal-700 mb-4">{selected.description}</p>
            <label className="block text-sm font-medium text-ink mb-1">Resolution notes</label>
            <textarea rows={3} className="input-field mb-4" value={notes} onChange={(e) => setNotes(e.target.value)} />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button className="btn-secondary" onClick={() => updateStatus('In Progress')}>In Progress</button>
              <button className="btn-primary" onClick={() => updateStatus('Resolved')}>Resolved</button>
              <button className="btn-secondary text-red-600" onClick={() => setSelected(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}