import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import api from '@/lib/api';

const COLORS = ['#1F7A72', '#D08935', '#DC2626', '#94A3B8', '#3F9C92', '#B36E22'];

export default function AnalyticsPage() {
  const [byType, setByType] = useState<any[]>([]);
  const [distribution, setDistribution] = useState<any[]>([]);
  const [complaintsByType, setComplaintsByType] = useState<any[]>([]);
  const [maintenanceTrend, setMaintenanceTrend] = useState<any[]>([]);
  const [userRegs, setUserRegs] = useState<any[]>([]);
  const [exportType, setExportType] = useState('water_usage');
  const [exportFormat, setExportFormat] = useState('pdf');

  useEffect(() => {
    api.get('/dashboard/charts/water-points-by-type').then((r) => setByType(r.data.data.map((d: any) => ({ name: d.type, value: Number(d.count) }))));
    api.get('/dashboard/charts/water-points-distribution').then((r) => setDistribution(r.data.data.map((d: any) => ({ name: d.sub_county, count: Number(d.count) }))));
    api.get('/dashboard/charts/complaints-by-type').then((r) => setComplaintsByType(r.data.data.map((d: any) => ({ name: d.type, value: Number(d.count) }))));
    api.get('/dashboard/charts/maintenance-trends?months=6').then((r) => setMaintenanceTrend(r.data.data.map((d: any) => ({ month: d.month, count: Number(d.count) }))));
    api.get('/dashboard/charts/user-registrations?months=6').then((r) => setUserRegs(r.data.data.map((d: any) => ({ month: d.month, count: Number(d.count) }))));
  }, []);

  function handleExport() {
    const token = localStorage.getItem('gwrt_access_token');
    const base = import.meta.env.VITE_API_URL || '/api';
    const url = `${base}/reports/export?type=${exportType}&format=${exportFormat}`;
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.blob())
      .then((blob) => {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `${exportType}_report.${exportFormat === 'excel' ? 'xlsx' : exportFormat}`;
        link.click();
      });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">Analytics & Reports</h1>
          <p className="text-sm text-teal-600">Trends across water points, complaints, and maintenance.</p>
        </div>
        <div className="flex gap-2">
          <select className="input-field" value={exportType} onChange={(e) => setExportType(e.target.value)}>
            <option value="water_usage">Water Usage</option>
            <option value="complaint">Complaints</option>
            <option value="maintenance">Maintenance</option>
          </select>
          <select className="input-field" value={exportFormat} onChange={(e) => setExportFormat(e.target.value)}>
            <option value="pdf">PDF</option>
            <option value="excel">Excel</option>
            <option value="csv">CSV</option>
          </select>
          <button className="btn-primary whitespace-nowrap" onClick={handleExport}><Download size={16} /> Export</button>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="card p-5">
          <h2 className="font-semibold text-ink mb-4">Water Points by Type</h2>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={byType} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label>
                {byType.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5">
          <h2 className="font-semibold text-ink mb-4">Complaints by Type</h2>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={complaintsByType} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label>
                {complaintsByType.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5">
          <h2 className="font-semibold text-ink mb-4">Water Point Distribution by Sub-County</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={distribution}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EAF5F4" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#1F7A72" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5">
          <h2 className="font-semibold text-ink mb-4">Maintenance Activity (6 months)</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={maintenanceTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EAF5F4" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#D08935" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5 lg:col-span-2">
          <h2 className="font-semibold text-ink mb-4">User Registrations (6 months)</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={userRegs}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EAF5F4" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#3F9C92" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
