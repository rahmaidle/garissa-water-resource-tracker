import { useEffect, useMemo, useState } from 'react';
import { Upload, Send, Droplets, AlertTriangle, Wrench, MessageSquareWarning } from 'lucide-react';
import api from '@/lib/api';
import StatusBadge from '@/components/waterpoints/StatusBadge';
import { useToast } from '@/context/ToastContext';
import type { WaterPoint } from '@/types';

const STATUSES = ['Functional', 'Dry', 'Damaged', 'Under Maintenance'];

interface SummaryCounts {
  pendingComplaints: number;
  openMaintenance: number;
}

export default function OfficerDashboardPage() {
  const toast = useToast();
  const [points, setPoints] = useState<WaterPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadingFor, setUploadingFor] = useState<string | null>(null);
  const [reportDrafts, setReportDrafts] = useState<Record<string, string>>({});
  const [sendingReportFor, setSendingReportFor] = useState<string | null>(null);
  const [summary, setSummary] = useState<SummaryCounts>({ pendingComplaints: 0, openMaintenance: 0 });

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get('/water-points/assigned');
      setPoints(data.data);
    } finally {
      setLoading(false);
    }
  }

  async function loadSummary() {
    try {
      const [complaintsRes, maintenanceRes] = await Promise.all([
        api.get('/complaints', { params: { status: 'Pending', limit: 1 } }),
        api.get('/maintenance', { params: { mine: true, status: 'Scheduled', limit: 1 } }),
      ]);
      setSummary({
        pendingComplaints: complaintsRes.data.meta?.totalItems ?? 0,
        openMaintenance: maintenanceRes.data.meta?.totalItems ?? 0,
      });
    } catch {
      // Summary counts are a nice-to-have; a failed fetch shouldn't block the rest of the page.
    }
  }

  useEffect(() => { load(); loadSummary(); }, []);

  const stats = useMemo(() => {
    const functional = points.filter((p) => p.status === 'Functional').length;
    const needsAttention = points.filter((p) => p.status !== 'Functional').length;
    const levels = points.map((p) => p.water_level_percent).filter((v): v is number => v != null);
    const avgLevel = levels.length ? Math.round(levels.reduce((a, b) => a + b, 0) / levels.length) : null;
    return { total: points.length, functional, needsAttention, avgLevel };
  }, [points]);

  async function updateStatus(id: string, status: string) {
    await api.patch(`/water-points/${id}/status`, { status });
    load();
  }

  async function updateLevel(id: string, level: string) {
    if (level === '') return;
    await api.patch(`/water-points/${id}/status`, { waterLevelPercent: Number(level) });
    load();
  }

  async function handleUpload(id: string, files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploadingFor(id);
    const formData = new FormData();
    Array.from(files).forEach((f) => formData.append('images', f));
    try {
      await api.post(`/water-points/${id}/images`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      load();
    } finally {
      setUploadingFor(null);
    }
  }

  async function sendReport(id: string, name: string) {
    const notes = (reportDrafts[id] || '').trim();
    if (!notes) return;
    setSendingReportFor(id);
    try {
      await api.patch(`/water-points/${id}/status`, { notes });
      setReportDrafts((prev) => ({ ...prev, [id]: '' }));
      toast.success('Report sent', `Your update on ${name} was recorded.`);
    } catch {
      toast.error('Could not send report', 'Please try again.');
    } finally {
      setSendingReportFor(null);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">My Assigned Water Points</h1>
        <p className="text-sm text-teal-600">Update status, water levels, and upload site photos.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4 flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-teal-50 flex items-center justify-center text-teal-600">
            <Droplets size={18} />
          </div>
          <div>
            <p className="text-xs text-teal-500">Assigned Points</p>
            <p className="text-xl font-semibold text-ink">{stats.total}</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600">
            <AlertTriangle size={18} />
          </div>
          <div>
            <p className="text-xs text-teal-500">Needs Attention</p>
            <p className="text-xl font-semibold text-ink">{stats.needsAttention}</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-navy-50 flex items-center justify-center text-navy-600">
            <MessageSquareWarning size={18} />
          </div>
          <div>
            <p className="text-xs text-teal-500">Pending Complaints</p>
            <p className="text-xl font-semibold text-ink">{summary.pendingComplaints}</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-clay-50 flex items-center justify-center text-clay-600">
            <Wrench size={18} />
          </div>
          <div>
            <p className="text-xs text-teal-500">Scheduled Maintenance</p>
            <p className="text-xl font-semibold text-ink">{summary.openMaintenance}</p>
          </div>
        </div>
      </div>

      {loading && <p className="text-teal-500 text-sm">Loading...</p>}
      {!loading && points.length === 0 && <p className="text-teal-500 text-sm">You have no assigned water points yet.</p>}

      <div className="grid md:grid-cols-2 gap-4">
        {points.map((p) => (
          <div key={p.water_point_id} className="card p-5 space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-ink">{p.name}</h3>
                <p className="text-xs text-teal-500">{p.ward}, {p.sub_county}</p>
              </div>
              <StatusBadge status={p.status} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-teal-600 mb-1">Status</label>
                <select className="input-field text-sm" value={p.status} onChange={(e) => updateStatus(p.water_point_id, e.target.value)}>
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-teal-600 mb-1">Water Level (%)</label>
                <input
                  type="number" min={0} max={100} className="input-field text-sm"
                  defaultValue={p.water_level_percent ?? ''}
                  onBlur={(e) => updateLevel(p.water_point_id, e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm text-teal-700 cursor-pointer">
                <Upload size={16} />
                {uploadingFor === p.water_point_id ? 'Uploading...' : 'Upload site photos'}
                <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => handleUpload(p.water_point_id, e.target.files)} />
              </label>
              {p.images?.length > 0 && (
                <div className="flex gap-2 mt-2 flex-wrap">
                  {p.images.map((img) => (
                    <img key={img.imageId} src={img.url} className="h-14 w-14 object-cover rounded-md border border-teal-100" />
                  ))}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-teal-50">
              <label className="block text-xs font-medium text-teal-600 mb-1">Send a report</label>
              <textarea
                className="input-field text-sm resize-none"
                rows={2}
                placeholder="e.g. pump making unusual noise, needs a part..."
                value={reportDrafts[p.water_point_id] || ''}
                onChange={(e) => setReportDrafts((prev) => ({ ...prev, [p.water_point_id]: e.target.value }))}
              />
              <button
                type="button"
                className="btn-primary text-xs mt-2 inline-flex items-center gap-1.5 px-3 py-1.5"
                disabled={!reportDrafts[p.water_point_id]?.trim() || sendingReportFor === p.water_point_id}
                onClick={() => sendReport(p.water_point_id, p.name)}
              >
                <Send size={13} />
                {sendingReportFor === p.water_point_id ? 'Sending...' : 'Send Report'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}