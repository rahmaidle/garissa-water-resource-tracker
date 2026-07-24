import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import api from '@/lib/api';
import StatusBadge from '@/components/waterpoints/StatusBadge';
import type { Complaint } from '@/types';
import ComplaintDetailModal from '@/components/complaints/ComplaintDetailModal';

const STATUSES = ['Pending', 'In Progress', 'Resolved', 'Rejected'];

export default function ComplaintsPage() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Complaint | null>(null);

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get('/complaints', {
        params: { status: status || undefined, search: search || undefined, page, limit: 10 },
      });
      setComplaints(data.data);
      setTotalPages(data.meta.totalPages);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [page, status]);
  useEffect(() => {
    const t = setTimeout(() => { setPage(1); load(); }, 400);
    return () => clearTimeout(t);
  }, [search]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">Complaints</h1>
        <p className="text-sm text-teal-600">Review, assign, and resolve public complaints.</p>
      </div>

      <div className="card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-3 text-teal-400" />
          <input className="input-field pl-9" placeholder="Search by reference number or description..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="input-field sm:w-48" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-teal-100 text-left text-teal-600">
              <th className="px-4 py-3 font-medium">Reference</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Reporter</th>
              <th className="px-4 py-3 font-medium">Officer</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Submitted</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-8 text-center text-teal-500">Loading complaints...</td></tr>}
            {!loading && complaints.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-teal-500">No complaints found.</td></tr>}
            {complaints.map((c) => (
              <tr key={c.complaint_id} onClick={() => setSelected(c)} className="border-b border-teal-50 last:border-0 hover:bg-teal-50/40 cursor-pointer">
                <td className="px-4 py-3 font-medium text-ink">{c.reference_number}</td>
                <td className="px-4 py-3 text-teal-700">{c.type}</td>
                <td className="px-4 py-3 text-teal-700">{c.reporter_name}</td>
                <td className="px-4 py-3 text-teal-700">{c.officer_name || 'Unassigned'}</td>
                <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                <td className="px-4 py-3 text-teal-500">{new Date(c.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <button key={p} onClick={() => setPage(p)} className={`h-8 w-8 rounded-md text-sm ${p === page ? 'bg-teal-600 text-white' : 'bg-white border border-teal-100 text-teal-700'}`}>{p}</button>
          ))}
        </div>
      )}

      {selected && (
        <ComplaintDetailModal complaint={selected} onClose={() => setSelected(null)} onUpdated={() => { setSelected(null); load(); }} />
      )}
    </div>
  );
}
