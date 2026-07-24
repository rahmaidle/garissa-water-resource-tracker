import { useEffect, useState } from 'react';
import { Droplets, CheckCircle2, XCircle, Users, MessageSquareWarning, CircleCheck } from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid } from 'recharts';
import api from '@/lib/api';
import StatCard from '@/components/dashboard/StatCard';
import { SkeletonStatCard, SkeletonCard } from '@/components/ui/Skeleton';

const COLORS = ['#1F7A72', '#D08935', '#DC2626', '#94A3B8'];

interface Stats {
  waterPoints: { total: number; active: number; inactive: number };
  registeredUsers: number;
  complaints: { total: number; pending: number; resolved: number };
  averageWaterAvailability: number;
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [statusChart, setStatusChart] = useState<any[]>([]);
  const [trendChart, setTrendChart] = useState<any[]>([]);
  const [activity, setActivity] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [chartsLoading, setChartsLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/dashboard/stats').then((r) => setStats(r.data.data)),
    ]).finally(() => setLoading(false));

    Promise.all([
      api.get('/dashboard/charts/water-points-by-status').then((r) =>
        setStatusChart(r.data.data.map((d: any) => ({ name: d.status, value: Number(d.count) })))
      ),
      api.get('/dashboard/charts/complaint-trends?months=6').then((r) =>
        setTrendChart(r.data.data.map((d: any) => ({ month: d.month, count: Number(d.count) })))
      ),
      api.get('/dashboard/recent-activity').then((r) => setActivity(r.data.data.slice(0, 8))),
    ]).finally(() => setChartsLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">Dashboard</h1>
        <p className="text-sm text-teal-600">Overview of water resources across Garissa County.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {loading ? (
          Array.from({ length: 8 }).map((_, i) => <SkeletonStatCard key={i} />)
        ) : (
          <>
            <StatCard label="Total Water Points" value={stats?.waterPoints.total ?? '—'} icon={Droplets} tone="teal" />
            <StatCard label="Active Water Points" value={stats?.waterPoints.active ?? '—'} icon={CheckCircle2} tone="teal" />
            <StatCard label="Inactive Water Points" value={stats?.waterPoints.inactive ?? '—'} icon={XCircle} tone="clay" />
            <StatCard label="Registered Users" value={stats?.registeredUsers ?? '—'} icon={Users} tone="gray" />
            <StatCard label="Pending Reports" value={stats?.complaints.pending ?? '—'} icon={MessageSquareWarning} tone="red" />
            <StatCard label="Resolved Reports" value={stats?.complaints.resolved ?? '—'} icon={CircleCheck} tone="teal" />
            <StatCard label="Avg. Water Availability" value={`${stats?.averageWaterAvailability ?? 0}%`} icon={Droplets} tone="teal" />
            <StatCard label="Total Complaints" value={stats?.complaints.total ?? '—'} icon={MessageSquareWarning} tone="clay" />
          </>
        )}
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        {chartsLoading ? (
          <>
            <SkeletonCard />
            <SkeletonCard />
          </>
        ) : (
          <>
            <div className="card p-5">
              <h2 className="font-semibold text-ink mb-4">Water Points by Status</h2>
              {statusChart.length === 0 ? (
                <p className="text-sm text-teal-500 py-16 text-center">No water point data yet.</p>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={statusChart} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label>
                      {statusChart.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="card p-5">
              <h2 className="font-semibold text-ink mb-4">Complaint Trends (6 months)</h2>
              {trendChart.length === 0 ? (
                <p className="text-sm text-teal-500 py-16 text-center">No complaint trend data yet.</p>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={trendChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EAF5F4" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                    <Tooltip />
                    <Line type="monotone" dataKey="count" stroke="#1F7A72" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </>
        )}
      </div>

      <div className="card p-5">
        <h2 className="font-semibold text-ink mb-4">Recent Activity</h2>
        <div className="space-y-3">
          {chartsLoading && Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton h-5 w-full rounded" />
          ))}
          {!chartsLoading && activity.length === 0 && <p className="text-sm text-teal-500">No recent activity yet.</p>}
          {!chartsLoading && activity.map((a) => (
            <div key={a.audit_id} className="flex items-center justify-between text-sm border-b border-teal-50 pb-2 last:border-0">
              <span className="text-ink">{a.action.replace(/_/g, ' ')} <span className="text-teal-500">by {a.user_name || 'system'}</span></span>
              <span className="text-teal-400 text-xs">{new Date(a.created_at).toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}