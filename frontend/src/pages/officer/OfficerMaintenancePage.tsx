import { useEffect, useState } from 'react';
import api from '@/lib/api';
import StatusBadge from '@/components/waterpoints/StatusBadge';

interface MaintenanceRecord {
  maintenance_id: string;
  status: string;
  description: string;
  water_point_name: string;
  scheduled_date: string | null;
}

export default function OfficerMaintenancePage() {
  const [records, setRecords] = useState<MaintenanceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get('/maintenance', { params: { mine: true, limit: 50 } });
      setRecords(data.data);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, []);

  async function updateStatus(id: string, status: string) {
    await api.patch(`/maintenance/${id}`, { status, completedDate: status === 'Completed' ? new Date().toISOString().slice(0, 10) : undefined });
    load();
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">My Maintenance Tasks</h1>
        <p className="text-sm text-teal-600">Track work assigned to you.</p>
      </div>

      {loading && (
        <div className="card px-4 py-8 text-center text-teal-500 text-sm">Loading...</div>
      )}

      {!loading && records.length === 0 && (
        <div className="card px-4 py-8 text-center text-teal-500 text-sm">No maintenance tasks assigned.</div>
      )}

      {!loading && records.length > 0 && (
        <>
          {/* Mobile: stacked cards */}
          <div className="space-y-3 sm:hidden">
            {records.map((r) => (
              <div key={r.maintenance_id} className="card p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium text-ink leading-snug">{r.water_point_name}</p>
                  <StatusBadge status={r.status} />
                </div>
                <p className="text-sm text-teal-700">{r.description}</p>
                <p className="text-xs text-teal-500">
                  Scheduled: {r.scheduled_date ? new Date(r.scheduled_date).toLocaleDateString() : '—'}
                </p>
                <select
                  className="w-full text-sm rounded-md border border-teal-100 px-3 py-2"
                  value={r.status}
                  onChange={(e) => updateStatus(r.maintenance_id, e.target.value)}
                >
                  {['Scheduled', 'In Progress', 'Completed', 'Cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            ))}
          </div>

          {/* Desktop / tablet: table */}
          <div className="card overflow-x-auto hidden sm:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-teal-100 text-left text-teal-600">
                  <th className="px-4 py-3 font-medium">Water Point</th>
                  <th className="px-4 py-3 font-medium">Description</th>
                  <th className="px-4 py-3 font-medium">Scheduled</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Update</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.maintenance_id} className="border-b border-teal-50 last:border-0">
                    <td className="px-4 py-3 font-medium text-ink">{r.water_point_name}</td>
                    <td className="px-4 py-3 text-teal-700 max-w-xs truncate">{r.description}</td>
                    <td className="px-4 py-3 text-teal-700">{r.scheduled_date ? new Date(r.scheduled_date).toLocaleDateString() : '—'}</td>
                    <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                    <td className="px-4 py-3 text-right">
                      <select className="text-xs rounded-md border border-teal-100 px-2 py-1" value={r.status} onChange={(e) => updateStatus(r.maintenance_id, e.target.value)}>
                        {['Scheduled', 'In Progress', 'Completed', 'Cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}